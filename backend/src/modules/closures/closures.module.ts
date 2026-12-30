import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClosuresController } from './controllers/closures.controller';
import { ClosuresService } from './services/closures.service';
import { ClosuresRepository } from './repositories/closures.repository';
import { DailyClosure } from './entities/daily-closure.entity';
import { RouteSheet } from '../route-sheets/entities/route-sheet.entity';
import { RouteSheetItem } from '../route-sheets/entities/route-sheet-item.entity';
import { CLOSURES_REPOSITORY } from './interfaces/closures-repository.interface';
import { StaffModule } from '../staff/staff.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FinancialAccountsModule } from "../financial-accounts/financial-accounts.module";
import { CashboxModule } from "../cashbox/cashbox.module";
import { CashMovement } from "../cash-movements/entities/cash-movement.entity";
import { Cashbox as CashboxEntity } from "../cashbox/entities/cashbox.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DailyClosure,
      RouteSheet,
      RouteSheetItem,
      CashMovement,
      CashboxEntity,
    ]),
    StaffModule,
    NotificationsModule,
    FinancialAccountsModule,
    CashboxModule,
  ],
  controllers: [ClosuresController],
  providers: [
    ClosuresService,
    { provide: CLOSURES_REPOSITORY, useClass: ClosuresRepository },
  ],
  exports: [ClosuresService],
})
export class ClosuresModule {}
