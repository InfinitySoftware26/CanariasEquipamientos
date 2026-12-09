import { createHash } from "node:crypto";
import { createReadStream, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { MigrationExecutor } from "typeorm";
import baselineDataSource from "../src/database/baseline-data-source";
import {
  CANONICAL_BASELINE_NAME,
  CANONICAL_BASELINE_TIMESTAMP,
} from "../src/database/schema/baseline.constants";
import {
  CanonicalSchemaManifest,
  compareDatabaseToCanonical,
  compareSchemaSnapshots,
  formatSchemaDifferences,
  readSchemaSnapshot,
} from "../src/database/schema/schema-snapshot";

function parseArguments(): {
  backupPath: string;
  responsible: string;
} {
  const args = process.argv.slice(2);
  const values = new Map<string, string>();
  let backupVerified = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--") {
      continue;
    }
    if (argument === "--backup-verified") {
      backupVerified = true;
      continue;
    }

    const [key, inlineValue] = argument.split("=", 2);
    if (inlineValue !== undefined) {
      values.set(key, inlineValue);
    } else if (index + 1 < args.length) {
      values.set(key, args[index + 1]);
      index += 1;
    }
  }

  const backupPath = values.get("--backup");
  const responsible = values.get("--responsible");
  if (!backupPath || !responsible || !backupVerified) {
    throw new Error(
      'Usage: pnpm run db:baseline:adopt --backup <verified-backup-file> --backup-verified --responsible "<name>"',
    );
  }

  return { backupPath, responsible };
}

async function hashFile(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const stream = createReadStream(filePath);
    stream.on("data", (chunk: string | Buffer) => hash.update(chunk));
    stream.on("error", rejectPromise);
    stream.on("end", resolvePromise);
  });
  return hash.digest("hex");
}

async function confirmAdoption(): Promise<void> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error(
      "Baseline adoption requires an interactive terminal confirmation.",
    );
  }

  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await prompt.question(
      'Type "ADOPT CANONICAL BASELINE" to record the baseline without executing its DDL: ',
    );
    if (answer !== "ADOPT CANONICAL BASELINE") {
      throw new Error("Baseline adoption was not confirmed.");
    }
  } finally {
    prompt.close();
  }
}

async function main(): Promise<void> {
  const { backupPath, responsible } = parseArguments();
  const resolvedBackupPath = resolve(backupPath);
  const backupStats = statSync(resolvedBackupPath);

  if (!backupStats.isFile() || backupStats.size === 0) {
    throw new Error("The verified backup path must be a non-empty file.");
  }

  const backupHash = await hashFile(resolvedBackupPath);
  const manifest = JSON.parse(
    readFileSync(
      resolve(process.cwd(), "src/database/schema/canonical-schema.json"),
      "utf8",
    ),
  ) as CanonicalSchemaManifest;

  await baselineDataSource.initialize();

  try {
    const queryRunner = baselineDataSource.createQueryRunner();
    let differences;
    try {
      differences = await compareDatabaseToCanonical(queryRunner, manifest);
    } finally {
      await queryRunner.release();
    }

    if (differences.length > 0) {
      throw new Error(
        `Adoption refused: the schema differs from the canonical baseline:\n${formatSchemaDifferences(differences)}`,
      );
    }

    const [tableState] = await baselineDataSource.query(`
      SELECT to_regclass('public.migrations') IS NOT NULL AS exists
    `);
    if (!tableState.exists) {
      throw new Error(
        "Adoption refused: the migrations table is absent; the schema is not structurally equivalent to the canonical dump.",
      );
    }

    const history = await baselineDataSource.query(`
      SELECT id, "timestamp", name
      FROM public.migrations
      ORDER BY id
    `);
    if (
      history.some(
        (migration: { name: string; timestamp: string | number }) =>
          migration.name === CANONICAL_BASELINE_NAME ||
          Number(migration.timestamp) === CANONICAL_BASELINE_TIMESTAMP,
      )
    ) {
      throw new Error(
        "Adoption refused: the canonical baseline marker or timestamp is already present in migration history.",
      );
    }

    const [sequenceState] = await baselineDataSource.query(`
      SELECT last_value, is_called
      FROM public.migrations_id_seq
    `);
    const [maximumId] = await baselineDataSource.query(`
      SELECT MAX(id) AS maximum_id
      FROM public.migrations
    `);
    const nextSequenceValue = sequenceState.is_called
      ? Number(sequenceState.last_value) + 1
      : Number(sequenceState.last_value);
    if (
      maximumId.maximum_id !== null &&
      nextSequenceValue <= Number(maximumId.maximum_id)
    ) {
      throw new Error(
        "Adoption refused: migrations_id_seq is behind the migration history. No sequence repair was attempted.",
      );
    }

    console.log("Canonical schema verified; no schema differences found.");
    console.log(
      `Historical rows found: ${history.length}. Existing rows will be preserved.`,
    );
    if (history.length === 0) {
      console.log("The existing migration history is empty.");
    } else {
      for (const migration of history) {
        console.log(
          `  id=${migration.id} timestamp=${migration.timestamp} name=${migration.name}`,
        );
      }
    }
    console.log(
      "Limitation: this verifies schema equivalence only; missing historical migration records and unavailable migration sources will not be reconstructed or validated.",
    );
    console.log(
      `Backup attested by ${responsible}: ${resolvedBackupPath} (SHA-256 ${backupHash}).`,
    );
    console.log(
      "The operation will add only the baseline marker using TypeORM fake mode; baseline DDL will not run.",
    );

    await confirmAdoption();
    const adoptionRunner = baselineDataSource.createQueryRunner();
    try {
      await adoptionRunner.startTransaction();
      await adoptionRunner.query(
        "LOCK TABLE public.migrations IN ACCESS EXCLUSIVE MODE",
      );
      const tables: Array<{ name: string }> = await adoptionRunner.query(`
        SELECT format('%I.%I', n.nspname, c.relname) AS name
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'extensions')
          AND c.relkind IN ('r', 'p')
        ORDER BY n.nspname, c.relname
      `);
      for (const table of tables) {
        await adoptionRunner.query(
          `LOCK TABLE ${table.name} IN ACCESS SHARE MODE`,
        );
      }

      const finalDifferences = compareSchemaSnapshots(
        manifest.snapshot,
        await readSchemaSnapshot(adoptionRunner),
      );
      if (finalDifferences.length > 0) {
        throw new Error(
          `Adoption refused: the schema changed after confirmation:\n${formatSchemaDifferences(finalDifferences)}`,
        );
      }
      const [collision] = await adoptionRunner.query(
        `SELECT COUNT(*)::integer AS count FROM public.migrations
         WHERE name = $1 OR "timestamp" = $2`,
        [CANONICAL_BASELINE_NAME, CANONICAL_BASELINE_TIMESTAMP],
      );
      if (collision.count !== 0) {
        throw new Error(
          "Adoption refused: the baseline marker or timestamp is already present.",
        );
      }

      const executor = new MigrationExecutor(
        baselineDataSource,
        adoptionRunner,
      );
      executor.fake = true;
      executor.transaction = "all";
      await executor.executePendingMigrations();
      const [marker] = await adoptionRunner.query(
        `SELECT COUNT(*)::integer AS count FROM public.migrations
         WHERE name = $1 AND "timestamp" = $2`,
        [CANONICAL_BASELINE_NAME, CANONICAL_BASELINE_TIMESTAMP],
      );
      if (marker.count !== 1) {
        throw new Error(
          "Adoption failed to record exactly one canonical baseline marker.",
        );
      }
      await adoptionRunner.commitTransaction();
    } catch (error) {
      if (adoptionRunner.isTransactionActive) {
        await adoptionRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await adoptionRunner.release();
    }
    console.log(
      "Baseline marker recorded. Existing migration history was not rewritten.",
    );
  } finally {
    await baselineDataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Baseline adoption failed:", error);
  process.exitCode = 1;
});
