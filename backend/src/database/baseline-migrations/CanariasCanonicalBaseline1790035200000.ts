import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { MigrationInterface, QueryRunner } from "typeorm";
import { CANONICAL_BASELINE_NAME } from "../schema/baseline.constants";
import {
  CanonicalSchemaManifest,
  compareSchemaSnapshots,
  formatSchemaDifferences,
  readSchemaSnapshot,
} from "../schema/schema-snapshot";

export class CanariasCanonicalBaseline1790035200000 implements MigrationInterface {
  name = CANONICAL_BASELINE_NAME;

  async up(queryRunner: QueryRunner): Promise<void> {
    const manifest = JSON.parse(
      readFileSync(
        resolve(process.cwd(), "src/database/schema/canonical-schema.json"),
        "utf8",
      ),
    ) as CanonicalSchemaManifest;
    const baselineSql = readFileSync(
      resolve(process.cwd(), "src/database/schema/canonical-baseline.sql"),
      "utf8",
    );

    await queryRunner.query(baselineSql);

    const actual = await readSchemaSnapshot(queryRunner);
    const differences = compareSchemaSnapshots(manifest.snapshot, actual);
    if (differences.length > 0) {
      throw new Error(
        `Baseline verification failed before TypeORM could record it:\n${formatSchemaDifferences(differences)}`,
      );
    }
  }

  async down(): Promise<void> {
    throw new Error(
      "The canonical baseline is irreversible; restore a verified backup instead.",
    );
  }
}
