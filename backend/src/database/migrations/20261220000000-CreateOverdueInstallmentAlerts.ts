import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOverdueInstallmentAlerts20261220000000
  implements MigrationInterface
{
  name = "CreateOverdueInstallmentAlerts20261220000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public."OVERDUE_INSTALLMENT_ALERTS" (
        alert_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
        society_id uuid NOT NULL,
        sale_id uuid NOT NULL,
        client_id uuid NOT NULL,
        first_installment_id uuid NOT NULL,
        second_installment_id uuid NOT NULL,
        status character varying(16) DEFAULT 'pending' NOT NULL,
        attended_by uuid,
        attended_at timestamp with time zone,
        created_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT "PK_overdue_installment_alerts" PRIMARY KEY (alert_id),
        CONSTRAINT "UQ_overdue_installment_alert_pair"
          UNIQUE (society_id, sale_id, first_installment_id, second_installment_id),
        CONSTRAINT "CHK_overdue_installment_alert_status"
          CHECK (status IN ('pending', 'attended')),
        CONSTRAINT "FK_overdue_alert_society" FOREIGN KEY (society_id)
          REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_overdue_alert_sale" FOREIGN KEY (sale_id)
          REFERENCES public."SALES"(sale_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_overdue_alert_client" FOREIGN KEY (client_id)
          REFERENCES public."CLIENT"(client_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_overdue_alert_first_installment" FOREIGN KEY (first_installment_id)
          REFERENCES public."INSTALLMENTS"(installment_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_overdue_alert_second_installment" FOREIGN KEY (second_installment_id)
          REFERENCES public."INSTALLMENTS"(installment_id) ON DELETE RESTRICT,
        CONSTRAINT "FK_overdue_alert_attended_by" FOREIGN KEY (attended_by)
          REFERENCES public."STAFF"(staff_id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_overdue_alerts_society_status_date"
        ON public."OVERDUE_INSTALLMENT_ALERTS" (society_id, status, created_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS public."OVERDUE_INSTALLMENT_ALERTS"');
  }
}
