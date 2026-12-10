import dataSource from "../src/database/data-source";
import {
  CANONICAL_BASELINE_NAME,
  CANONICAL_BASELINE_TIMESTAMP,
} from "../src/database/schema/baseline.constants";

async function main(): Promise<void> {
  await dataSource.initialize();

  try {
    const [tableState] = await dataSource.query(`
      SELECT to_regclass('public.migrations') IS NOT NULL AS exists
    `);

    if (!tableState.exists) {
      throw new Error(
        "Migration execution refused: no TypeORM migration history exists. Run db:install for an empty database or use the explicit baseline-adoption procedure for an existing database.",
      );
    }

    const baselineRows = await dataSource.query(
      `SELECT
         COUNT(*) FILTER (
           WHERE name = $1 AND "timestamp" = $2
         )::integer AS exact_count,
         COUNT(*) FILTER (
           WHERE name = $1 OR "timestamp" = $2
         )::integer AS collision_count
       FROM public.migrations
       WHERE name = $1 OR "timestamp" = $2`,
      [CANONICAL_BASELINE_NAME, CANONICAL_BASELINE_TIMESTAMP],
    );

    if (
      baselineRows[0].exact_count !== 1 ||
      baselineRows[0].collision_count !== 1
    ) {
      throw new Error(
        "Migration execution refused: the canonical baseline marker is missing, duplicated, or collides with another history row. Do not register it with migration:run; verify and explicitly adopt the baseline if appropriate.",
      );
    }

    const migrations = await dataSource.runMigrations({
      transaction: "all",
    });

    if (migrations.length === 0) {
      console.log("No pending migrations.");
    } else {
      console.log(
        `Executed ${migrations.length} pending migration(s): ${migrations
          .map((migration) => migration.name)
          .join(", ")}`,
      );
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Migration execution failed:", error);
  process.exitCode = 1;
});
