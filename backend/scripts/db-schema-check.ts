import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import dataSource from "../src/database/data-source";
import {
  CanonicalSchemaManifest,
  compareDatabaseToCanonical,
  formatSchemaDifferences,
} from "../src/database/schema/schema-snapshot";

async function main(): Promise<void> {
  const manifestPath = resolve(
    process.cwd(),
    "src/database/schema/canonical-schema.json",
  );
  const manifest = JSON.parse(
    readFileSync(manifestPath, "utf8"),
  ) as CanonicalSchemaManifest;

  await dataSource.initialize();
  const queryRunner = dataSource.createQueryRunner();

  try {
    const differences = await compareDatabaseToCanonical(queryRunner, manifest);

    if (differences.length > 0) {
      console.error("Schema does not match the canonical PostgreSQL schema:");
      console.error(formatSchemaDifferences(differences));
      process.exitCode = 1;
      return;
    }

    console.log("Schema matches the canonical PostgreSQL 17 baseline.");
    console.log(
      "Verification ran in a read-only transaction; no changes made.",
    );
  } finally {
    await queryRunner.release();
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Schema verification failed:", error);
  process.exitCode = 1;
});
