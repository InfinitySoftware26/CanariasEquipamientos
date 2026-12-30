import {
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { DataSource } from "typeorm";
import { NotificationDeliveryStatus } from "../../../common/enums/notification-delivery-status.enum";
import { NotificationType } from "../../../common/enums/notification-type.enum";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";
import { Notification } from "../../notifications/entities/notification.entity";
import { NotificationDelivery } from "../../notification-deliveries/entities/notification-delivery.entity";
import { StaffService } from "../../staff/services/staff.service";
import { OverdueInstallmentAlert } from "../entities/overdue-installment-alert.entity";
import { OverdueAlertStatus } from "../enums/overdue-alert-status.enum";

interface OverduePair {
  societyId: string;
  saleId: string;
  clientId: string;
  clientName: string;
  firstInstallmentId: string;
  secondInstallmentId: string;
}

@Injectable()
export class OverdueInstallmentAlertsService {
  private readonly logger = new Logger(OverdueInstallmentAlertsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly staffService: StaffService,
  ) {}

  findBySociety(societyId: string, status?: OverdueAlertStatus) {
    return this.dataSource.getRepository(OverdueInstallmentAlert).find({
      where: { societyId, ...(status ? { status } : {}) },
      relations: {
        client: true,
        firstInstallment: true,
        secondInstallment: true,
      },
      order: { createdAt: "DESC" },
    });
  }

  async attend(id: string, user: JwtPayload): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(OverdueInstallmentAlert);
      const alert = await repository.findOne({
        where: { alertId: id, societyId: user.societyId },
        lock: { mode: "pessimistic_write" },
      });
      if (!alert) throw new NotFoundException("Alerta de mora no encontrado");
      if (alert.status === OverdueAlertStatus.ATTENDED) return;
      await repository.update(
        { alertId: id, societyId: user.societyId },
        {
          status: OverdueAlertStatus.ATTENDED,
          attendedBy: user.sub,
          attendedAt: new Date(),
        },
      );
    });
  }

  @Cron("0 0 9 * * *", {
    name: "notify-consecutive-overdue-installments",
    timeZone: "America/Argentina/Buenos_Aires",
    waitForCompletion: true,
  })
  async scanDaily(): Promise<void> {
    const date = this.getTodayInArgentina();
    try {
      const candidates = await this.findConsecutiveOverduePairs(date);
      let created = 0;
      for (const candidate of candidates) {
        if (await this.createAlertAndNotification(candidate)) created++;
      }
      this.logger.log(
        `Escaneo de mora completado: pares=${candidates.length}, alertas nuevas=${created}, fecha=${date}`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error desconocido";
      this.logger.error(`Falló el escaneo de alertas de mora: ${message}`);
    }
  }

  async findConsecutiveOverduePairs(referenceDate: string): Promise<OverduePair[]> {
    return this.dataSource.query(
      `
        SELECT installment_a.society_id AS "societyId",
          installment_a.sale_id AS "saleId",
          installment_a.client_id AS "clientId",
          COALESCE(
            NULLIF(TRIM(CONCAT_WS(' ', client.name, client.surname)), ''),
            installment_a.client_id::text
          ) AS "clientName",
          installment_a.installment_id AS "firstInstallmentId",
          installment_b.installment_id AS "secondInstallmentId"
        FROM public."INSTALLMENTS" installment_a
        JOIN public."INSTALLMENTS" installment_b
          ON installment_b.sale_id = installment_a.sale_id
         AND installment_b.society_id = installment_a.society_id
         AND installment_b.installment_number = installment_a.installment_number + 1
        LEFT JOIN public."CLIENT" client
          ON client.client_id = installment_a.client_id
        WHERE installment_a.due_date < $1::date
          AND installment_b.due_date < $1::date
          AND installment_a.remaining_amount > 0
          AND installment_b.remaining_amount > 0
          AND installment_a.is_refinanced = false
          AND installment_b.is_refinanced = false
          AND installment_a.status IN ('pending', 'partial', 'overdue')
          AND installment_b.status IN ('pending', 'partial', 'overdue')
        ORDER BY installment_a.society_id, installment_a.sale_id, installment_a.installment_number
      `,
      [referenceDate],
    );
  }

  private async createAlertAndNotification(
    pair: OverduePair,
  ): Promise<boolean> {
    const recipients = (await this.staffService.findAll(pair.societyId)).filter(
      (staff) =>
        staff.role === StaffRole.ADMIN || staff.role === StaffRole.MANAGER,
    );
    return this.dataSource.transaction(async (manager) => {
      const inserted = await manager.query(
        `
          INSERT INTO public."OVERDUE_INSTALLMENT_ALERTS"
            (society_id, sale_id, client_id, first_installment_id, second_installment_id, status)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT ON CONSTRAINT "UQ_overdue_installment_alert_pair"
          DO NOTHING
          RETURNING alert_id
        `,
        [
          pair.societyId,
          pair.saleId,
          pair.clientId,
          pair.firstInstallmentId,
          pair.secondInstallmentId,
          OverdueAlertStatus.PENDING,
        ],
      );
      if (inserted.length === 0) return false;
      if (recipients.length === 0) {
        this.logger.warn(
          `Alerta ${inserted[0].alert_id} guardada sin destinatarios administrativos para sociedad ${pair.societyId}`,
        );
        return true;
      }
      const notificationRepo = manager.getRepository(Notification);
      const notification = await notificationRepo.save(
        notificationRepo.create({
          societyId: pair.societyId,
          type: NotificationType.SYSTEM,
          title: "Dos cuotas consecutivas impagas",
          message: `El cliente ${pair.clientName} acumula dos cuotas consecutivas impagas en la venta ${pair.saleId}.`,
          relatedEntityType: "overdue_installment_alert",
          relatedEntityId: inserted[0].alert_id,
        }),
      );
      const deliveryRepo = manager.getRepository(NotificationDelivery);
      await deliveryRepo.insert(
        recipients.map((recipient) => ({
          notificationId: notification.notificationId,
          staffId: recipient.staffId,
          status: NotificationDeliveryStatus.SENT,
          sentAt: new Date(),
        })),
      );
      return true;
    });
  }

  private getTodayInArgentina(): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const part = (type: string) =>
      parts.find((value) => value.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
  }
}
