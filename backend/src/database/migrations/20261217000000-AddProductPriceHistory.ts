import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProductPriceHistory20261217000000
  implements MigrationInterface
{
  name = "AddProductPriceHistory20261217000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public."PRODUCT_PRICE_HISTORY" (
        history_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        product_id uuid NOT NULL,
        society_id uuid NOT NULL,
        changed_by uuid NOT NULL,
        previous_price numeric(12,2) NOT NULL,
        new_price numeric(12,2) NOT NULL,
        change_type character varying(20) NOT NULL,
        created_at timestamp without time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_product_price_history" PRIMARY KEY (history_id),
        CONSTRAINT "FK_product_price_history_product"
          FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_product_price_history_society"
          FOREIGN KEY (society_id) REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_product_price_history_staff"
          FOREIGN KEY (changed_by) REFERENCES public."STAFF"(staff_id) ON DELETE RESTRICT,
        CONSTRAINT "CHK_product_price_history_change_type"
          CHECK (change_type IN ('individual', 'bulk'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_product_price_history_product_date"
        ON public."PRODUCT_PRICE_HISTORY" (product_id, created_at DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_product_price_history_society"
        ON public."PRODUCT_PRICE_HISTORY" (society_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS public."PRODUCT_PRICE_HISTORY"
    `);
  }
}
