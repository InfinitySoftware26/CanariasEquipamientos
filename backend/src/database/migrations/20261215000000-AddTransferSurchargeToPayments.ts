import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTransferSurchargeToPayments20261215000000
  implements MigrationInterface
{
  name = "AddTransferSurchargeToPayments20261215000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public."PAYMENTS"
        ADD COLUMN IF NOT EXISTS transfer_surcharge numeric(12,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS total_received numeric(12,2) NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS transfer_surcharge_applied boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      UPDATE public."PAYMENTS"
      SET transfer_surcharge = 0,
          total_received = amount,
          transfer_surcharge_applied = false
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public."PAYMENTS"
        DROP COLUMN IF EXISTS transfer_surcharge_applied,
        DROP COLUMN IF EXISTS total_received,
        DROP COLUMN IF EXISTS transfer_surcharge
    `);
  }
}
