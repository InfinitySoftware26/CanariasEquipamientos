import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { QueryRunner } from "typeorm";

export interface CanonicalSchemaManifest {
  source: {
    dump: string;
    sha256: string;
  };
  snapshot: Record<string, unknown>;
}

export interface SchemaDifference {
  category: string;
  missing: unknown[];
  unexpected: unknown[];
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([left], [right]) => left.localeCompare(right),
    );
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

export async function readSchemaSnapshot(
  queryRunner: QueryRunner,
): Promise<Record<string, unknown>> {
  const query = readFileSync(`${__dirname}/schema-snapshot.sql`, "utf8");
  const rows = await queryRunner.query(query);

  if (!Array.isArray(rows) || rows.length !== 1 || !rows[0]?.snapshot) {
    throw new Error("PostgreSQL returned an invalid schema snapshot.");
  }

  return rows[0].snapshot as Record<string, unknown>;
}

export function compareSchemaSnapshots(
  expected: Record<string, unknown>,
  actual: Record<string, unknown>,
): SchemaDifference[] {
  const categories = new Set([
    ...Object.keys(expected),
    ...Object.keys(actual),
  ]);
  const differences: SchemaDifference[] = [];

  for (const category of [...categories].sort()) {
    const expectedValue = expected[category];
    const actualValue = actual[category];

    if (Array.isArray(expectedValue) && Array.isArray(actualValue)) {
      const expectedRows = new Map(
        expectedValue.map((value) => [stableStringify(value), value]),
      );
      const actualRows = new Map(
        actualValue.map((value) => [stableStringify(value), value]),
      );
      const missing = [...expectedRows.entries()]
        .filter(([key]) => !actualRows.has(key))
        .map(([, value]) => value);
      const unexpected = [...actualRows.entries()]
        .filter(([key]) => !expectedRows.has(key))
        .map(([, value]) => value);

      if (missing.length > 0 || unexpected.length > 0) {
        differences.push({ category, missing, unexpected });
      }
    } else if (!isDeepStrictEqual(expectedValue, actualValue)) {
      differences.push({
        category,
        missing: [expectedValue],
        unexpected: [actualValue],
      });
    }
  }

  return differences;
}

export async function compareDatabaseToCanonical(
  queryRunner: QueryRunner,
  manifest: CanonicalSchemaManifest,
): Promise<SchemaDifference[]> {
  await queryRunner.startTransaction();

  try {
    await queryRunner.query("SET TRANSACTION READ ONLY");
    const actual = await readSchemaSnapshot(queryRunner);
    await queryRunner.commitTransaction();
    return compareSchemaSnapshots(manifest.snapshot, actual);
  } catch (error) {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction();
    }
    throw error;
  }
}

export function formatSchemaDifferences(
  differences: SchemaDifference[],
): string {
  return differences
    .map((difference) => {
      const rows = [
        ...difference.missing.map(
          (value) => `  missing: ${JSON.stringify(value)}`,
        ),
        ...difference.unexpected.map(
          (value) => `  unexpected: ${JSON.stringify(value)}`,
        ),
      ];
      return `${difference.category}:\n${rows.join("\n")}`;
    })
    .join("\n");
}
