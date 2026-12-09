import baselineDataSource from "../src/database/baseline-data-source";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  CanonicalSchemaManifest,
  compareDatabaseToCanonical,
  formatSchemaDifferences,
} from "../src/database/schema/schema-snapshot";

async function assertEmptyDatabase(
  manifest: CanonicalSchemaManifest,
): Promise<void> {
  const [state] = await baselineDataSource.query(`
    SELECT
      current_setting('server_version_num')::integer / 10000 AS postgres_major_version,
      to_jsonb(array_remove(current_schemas(false), current_user::text)) AS search_path,
      (
        SELECT COALESCE(jsonb_agg(nspname ORDER BY nspname), '[]'::jsonb)
        FROM pg_catalog.pg_namespace
        WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
      ) AS schemas,
      (
        SELECT COALESCE(
          jsonb_agg(jsonb_build_object('name', e.extname, 'schema', n.nspname) ORDER BY e.extname),
          '[]'::jsonb
        )
        FROM pg_catalog.pg_extension e
        JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
        WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
      ) AS extensions,
      to_regclass('public.migrations') IS NOT NULL AS has_migrations,
      EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
      ) AS has_public_relations,
      EXISTS (
        SELECT 1
        FROM pg_catalog.pg_type t
        JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typelem = 0
          AND (
            t.typtype IN ('b', 'd', 'e', 'r')
            OR (t.typtype = 'c' AND t.typrelid = 0)
          )
      ) AS has_public_types,
      (
        SELECT n.nspname
        FROM pg_catalog.pg_extension e
        JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
        WHERE e.extname = 'uuid-ossp'
      ) AS uuid_extension_schema
  `);

  if (state.postgres_major_version !== manifest.snapshot.postgresMajorVersion) {
    throw new Error(
      "Clean installation requires the PostgreSQL major version declared by the canonical manifest.",
    );
  }

  if (
    JSON.stringify(state.search_path) !==
      JSON.stringify(manifest.snapshot.searchPath) ||
    JSON.stringify(state.schemas) !==
      JSON.stringify(manifest.snapshot.schemas) ||
    JSON.stringify(state.extensions) !==
      JSON.stringify(manifest.snapshot.extensions)
  ) {
    throw new Error(
      "Clean installation refused: schemas, extensions, or search_path differ from the expected empty PostgreSQL 17 setup.",
    );
  }

  if (
    state.has_migrations ||
    state.has_public_relations ||
    state.has_public_types
  ) {
    throw new Error(
      "Clean installation refused: the public schema is not empty. Use the explicit adoption procedure only after structural verification.",
    );
  }

  if (state.uuid_extension_schema !== "extensions") {
    throw new Error(
      'Clean installation requires the "uuid-ossp" extension in schema "extensions".',
    );
  }
}

async function main(): Promise<void> {
  const manifestPath = resolve(
    process.cwd(),
    "src/database/schema/canonical-schema.json",
  );
  const manifest = JSON.parse(
    readFileSync(manifestPath, "utf8"),
  ) as CanonicalSchemaManifest;

  await baselineDataSource.initialize();

  try {
    await assertEmptyDatabase(manifest);
    await baselineDataSource.runMigrations({ transaction: "all" });

    const queryRunner = baselineDataSource.createQueryRunner();
    try {
      const differences = await compareDatabaseToCanonical(
        queryRunner,
        manifest,
      );
      if (differences.length > 0) {
        throw new Error(
          `Installed baseline does not match the canonical schema:\n${formatSchemaDifferences(differences)}`,
        );
      }
    } finally {
      await queryRunner.release();
    }

    console.log(
      "Canonical baseline applied and TypeORM recorded it successfully.",
    );
  } finally {
    await baselineDataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Database installation failed:", error);
  process.exitCode = 1;
});
