import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateStockAndSupply20261218000000
  implements MigrationInterface
{
  name = "CreateStockAndSupply20261218000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public."STOCK_BALANCES" (
        stock_balance_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        product_id uuid NOT NULL,
        society_id uuid NOT NULL,
        quantity integer DEFAULT 0 NOT NULL,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        updated_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_stock_balances" PRIMARY KEY (stock_balance_id),
        CONSTRAINT "UQ_stock_balance_product_society" UNIQUE (product_id, society_id),
        CONSTRAINT "CHK_stock_balance_nonnegative" CHECK (quantity >= 0),
        CONSTRAINT "FK_stock_balance_product" FOREIGN KEY (product_id)
          REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_balance_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE public."STOCK_MOVEMENTS" (
        stock_movement_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        product_id uuid NOT NULL,
        society_id uuid NOT NULL,
        staff_id uuid NOT NULL,
        type character varying(16) NOT NULL,
        quantity integer NOT NULL,
        source_type character varying(32) NOT NULL,
        source_id uuid,
        notes text NOT NULL,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_stock_movements" PRIMARY KEY (stock_movement_id),
        CONSTRAINT "UQ_stock_movement_source" UNIQUE (source_type, source_id),
        CONSTRAINT "CHK_stock_movement_type" CHECK (type IN ('income', 'expense', 'adjustment')),
        CONSTRAINT "CHK_stock_movement_quantity" CHECK (quantity > 0),
        CONSTRAINT "FK_stock_movement_product" FOREIGN KEY (product_id)
          REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_movement_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_movement_staff" FOREIGN KEY (staff_id)
          REFERENCES public."STAFF"(staff_id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_stock_movements_society_date"
        ON public."STOCK_MOVEMENTS" (society_id, created_at DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_stock_movements_product_date"
        ON public."STOCK_MOVEMENTS" (product_id, created_at DESC)
    `);

    await queryRunner.query(`
      CREATE TABLE public."STOCK_REQUIREMENTS" (
        stock_requirement_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        sale_id uuid NOT NULL,
        sale_product_id uuid NOT NULL,
        product_id uuid NOT NULL,
        society_id uuid NOT NULL,
        requested_quantity integer NOT NULL,
        ordered_quantity integer DEFAULT 0 NOT NULL,
        reserved_quantity integer DEFAULT 0 NOT NULL,
        received_quantity integer DEFAULT 0 NOT NULL,
        status character varying(16) DEFAULT 'pending' NOT NULL,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        updated_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_stock_requirements" PRIMARY KEY (stock_requirement_id),
        CONSTRAINT "UQ_stock_requirement_sale_product" UNIQUE (sale_product_id),
        CONSTRAINT "CHK_stock_requirement_quantities" CHECK (
          requested_quantity > 0 AND ordered_quantity >= 0
          AND reserved_quantity >= 0 AND received_quantity >= 0
        ),
        CONSTRAINT "CHK_stock_requirement_status" CHECK (
          status IN ('pending', 'ordered', 'ready', 'fulfilled', 'cancelled')
        ),
        CONSTRAINT "FK_stock_requirement_sale" FOREIGN KEY (sale_id)
          REFERENCES public."SALES"(sale_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_requirement_sale_product" FOREIGN KEY (sale_product_id)
          REFERENCES public."SALE_PRODUCTS"(sale_product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_requirement_product" FOREIGN KEY (product_id)
          REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_requirement_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_stock_requirements_open"
        ON public."STOCK_REQUIREMENTS" (society_id, status, created_at)
    `);

    await queryRunner.query(`
      CREATE TABLE public."STOCK_PURCHASE_ORDERS" (
        purchase_order_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        society_id uuid NOT NULL,
        supplier_id uuid NOT NULL,
        created_by uuid NOT NULL,
        status character varying(16) DEFAULT 'open' NOT NULL,
        notes text,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        updated_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_stock_purchase_orders" PRIMARY KEY (purchase_order_id),
        CONSTRAINT "CHK_stock_purchase_order_status" CHECK (
          status IN ('open', 'received', 'cancelled')
        ),
        CONSTRAINT "FK_stock_purchase_order_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_purchase_order_supplier" FOREIGN KEY (supplier_id)
          REFERENCES public."SUPPLIERS"(supplier_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_purchase_order_staff" FOREIGN KEY (created_by)
          REFERENCES public."STAFF"(staff_id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_stock_purchase_orders_society_date"
        ON public."STOCK_PURCHASE_ORDERS" (society_id, created_at DESC)
    `);

    await queryRunner.query(`
      CREATE TABLE public."STOCK_PURCHASE_ORDER_ITEMS" (
        purchase_order_item_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        purchase_order_id uuid NOT NULL,
        product_id uuid NOT NULL,
        stock_requirement_id uuid,
        quantity integer NOT NULL,
        CONSTRAINT "PK_stock_purchase_order_items" PRIMARY KEY (purchase_order_item_id),
        CONSTRAINT "CHK_stock_purchase_order_item_quantity" CHECK (quantity > 0),
        CONSTRAINT "FK_stock_purchase_order_item_order" FOREIGN KEY (purchase_order_id)
          REFERENCES public."STOCK_PURCHASE_ORDERS"(purchase_order_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_purchase_order_item_product" FOREIGN KEY (product_id)
          REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_stock_purchase_order_item_requirement" FOREIGN KEY (stock_requirement_id)
          REFERENCES public."STOCK_REQUIREMENTS"(stock_requirement_id) ON DELETE RESTRICT
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS public."STOCK_PURCHASE_ORDER_ITEMS"');
    await queryRunner.query('DROP TABLE IF EXISTS public."STOCK_PURCHASE_ORDERS"');
    await queryRunner.query('DROP TABLE IF EXISTS public."STOCK_REQUIREMENTS"');
    await queryRunner.query('DROP TABLE IF EXISTS public."STOCK_MOVEMENTS"');
    await queryRunner.query('DROP TABLE IF EXISTS public."STOCK_BALANCES"');
  }
}
