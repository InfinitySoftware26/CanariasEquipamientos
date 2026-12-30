import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFinancialAccountsAndLinks20261219000000
  implements MigrationInterface
{
  name = "AddFinancialAccountsAndLinks20261219000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public."FINANCIAL_ACCOUNTS" (
        account_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        society_id uuid NOT NULL,
        name character varying(100) NOT NULL,
        type character varying(20) NOT NULL,
        initial_balance numeric(12,2) DEFAULT 0 NOT NULL,
        is_active boolean DEFAULT true NOT NULL,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        updated_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_financial_accounts" PRIMARY KEY (account_id),
        CONSTRAINT "CHK_financial_account_type"
          CHECK (type IN ('cash', 'bank', 'digital', 'fund')),
        CONSTRAINT "CHK_financial_account_initial_balance"
          CHECK (initial_balance >= 0),
        CONSTRAINT "FK_financial_account_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_financial_account_society_name"
        ON public."FINANCIAL_ACCOUNTS" (society_id, lower(name))
    `);
    await queryRunner.query(`
      INSERT INTO public."FINANCIAL_ACCOUNTS"
        (society_id, name, type, initial_balance)
      SELECT society.society_id, 'Caja principal', 'cash',
        COALESCE((
          SELECT cashbox.opening_balance
          FROM public."CASHBOX" cashbox
          WHERE cashbox.society_id = society.society_id
          ORDER BY cashbox.opening_date ASC, cashbox.created_at ASC
          LIMIT 1
        ), 0)
      FROM public."SOCIETYS" society
      ON CONFLICT DO NOTHING
    `);

    await queryRunner.query(`
      ALTER TABLE public."CASH_MOVEMENTS"
        ADD COLUMN account_id uuid,
        ADD COLUMN destination_account_id uuid,
        ADD COLUMN related_closure_id uuid,
        ADD COLUMN source_type character varying(40),
        ADD COLUMN source_id uuid
    `);
    await queryRunner.query(`
      UPDATE public."CASH_MOVEMENTS" movement
      SET account_id = account.account_id
      FROM public."FINANCIAL_ACCOUNTS" account
      WHERE account.society_id = movement.society_id
        AND account.name = 'Caja principal'
        AND movement.account_id IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public."CASH_MOVEMENTS"
        ALTER COLUMN account_id SET NOT NULL,
        ADD CONSTRAINT "FK_cash_movement_account" FOREIGN KEY (account_id)
          REFERENCES public."FINANCIAL_ACCOUNTS"(account_id) ON DELETE RESTRICT,
        ADD CONSTRAINT "FK_cash_movement_destination_account"
          FOREIGN KEY (destination_account_id)
          REFERENCES public."FINANCIAL_ACCOUNTS"(account_id) ON DELETE RESTRICT,
        ADD CONSTRAINT "FK_cash_movement_closure"
          FOREIGN KEY (related_closure_id)
          REFERENCES public."DAILY_CLOSURES"(closure_id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_cash_movements_account_date"
        ON public."CASH_MOVEMENTS" (account_id, created_at DESC)
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_cash_movement_source"
        ON public."CASH_MOVEMENTS" (society_id, source_type, source_id)
        WHERE source_id IS NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE public."SUPPLIER_PAYMENTS"
        ADD COLUMN account_id uuid,
        ADD COLUMN idempotency_key uuid
    `);
    await queryRunner.query(`
      UPDATE public."SUPPLIER_PAYMENTS" payment
      SET account_id = account.account_id
      FROM public."FINANCIAL_ACCOUNTS" account
      WHERE account.society_id = payment.society_id
        AND account.name = 'Caja principal'
        AND payment.account_id IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public."SUPPLIER_PAYMENTS"
        ALTER COLUMN account_id SET NOT NULL,
        ADD CONSTRAINT "FK_supplier_payment_account" FOREIGN KEY (account_id)
          REFERENCES public."FINANCIAL_ACCOUNTS"(account_id) ON DELETE RESTRICT
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_supplier_payment_idempotency"
        ON public."SUPPLIER_PAYMENTS" (society_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public."RECEIPTS"
        ADD COLUMN account_id uuid,
        ADD COLUMN account_name character varying(100)
    `);
    await queryRunner.query(`
      UPDATE public."RECEIPTS" receipt
      SET account_id = payment.account_id,
          account_name = account.name
      FROM public."SUPPLIER_PAYMENTS" payment
      JOIN public."FINANCIAL_ACCOUNTS" account
        ON account.account_id = payment.account_id
      WHERE receipt.supplier_payment_id = payment.supplier_payment_id
        AND receipt.account_id IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public."RECEIPTS"
        ADD CONSTRAINT "FK_receipt_financial_account" FOREIGN KEY (account_id)
          REFERENCES public."FINANCIAL_ACCOUNTS"(account_id) ON DELETE RESTRICT
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public."RECEIPTS"
        DROP CONSTRAINT IF EXISTS "FK_receipt_financial_account",
        DROP COLUMN IF EXISTS account_name,
        DROP COLUMN IF EXISTS account_id
    `);
    await queryRunner.query('DROP INDEX IF EXISTS public."UQ_supplier_payment_idempotency"');
    await queryRunner.query(`
      ALTER TABLE public."SUPPLIER_PAYMENTS"
        DROP CONSTRAINT IF EXISTS "FK_supplier_payment_account",
        DROP COLUMN IF EXISTS idempotency_key,
        DROP COLUMN IF EXISTS account_id
    `);
    await queryRunner.query('DROP INDEX IF EXISTS public."UQ_cash_movement_source"');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_cash_movements_account_date"');
    await queryRunner.query(`
      ALTER TABLE public."CASH_MOVEMENTS"
        DROP CONSTRAINT IF EXISTS "FK_cash_movement_closure",
        DROP CONSTRAINT IF EXISTS "FK_cash_movement_destination_account",
        DROP CONSTRAINT IF EXISTS "FK_cash_movement_account",
        DROP COLUMN IF EXISTS source_id,
        DROP COLUMN IF EXISTS source_type,
        DROP COLUMN IF EXISTS related_closure_id,
        DROP COLUMN IF EXISTS destination_account_id,
        DROP COLUMN IF EXISTS account_id
    `);
    await queryRunner.query('DROP INDEX IF EXISTS public."UQ_financial_account_society_name"');
    await queryRunner.query('DROP TABLE IF EXISTS public."FINANCIAL_ACCOUNTS"');
  }
}
