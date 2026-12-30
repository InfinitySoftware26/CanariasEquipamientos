import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Client } from "../clients/entities/client.entity";
import { Installment } from "../installments/entities/installment.entity";
import { Notification } from "../notifications/entities/notification.entity";
import { NotificationDelivery } from "../notification-deliveries/entities/notification-delivery.entity";
import { Sale } from "../sales/entities/sale.entity";
import { StaffModule } from "../staff/staff.module";
import { OverdueInstallmentAlertsController } from "./controllers/overdue-installment-alerts.controller";
import { OverdueInstallmentAlert } from "./entities/overdue-installment-alert.entity";
import { OverdueInstallmentAlertsService } from "./services/overdue-installment-alerts.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OverdueInstallmentAlert,
      Installment,
      Client,
      Sale,
      Notification,
      NotificationDelivery,
    ]),
    StaffModule,
  ],
  controllers: [OverdueInstallmentAlertsController],
  providers: [OverdueInstallmentAlertsService],
})
export class OverdueInstallmentAlertsModule {}
