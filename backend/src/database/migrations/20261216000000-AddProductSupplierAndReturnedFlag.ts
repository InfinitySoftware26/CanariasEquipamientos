import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProductSupplierAndReturnedFlag20261216000000
  implements MigrationInterface
{
  name = "AddProductSupplierAndReturnedFlag20261216000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public."PRODUCTS"
        ADD COLUMN IF NOT EXISTS supplier_id uuid,
        ADD COLUMN IF NOT EXISTS is_returned boolean NOT NULL DEFAULT false
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public."PRODUCTS"
        DROP COLUMN IF EXISTS is_returned,
        DROP COLUMN IF EXISTS supplier_id
    `);
  }
}
