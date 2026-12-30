import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SupplierPaymentsController } from './controllers/supplier-payments.controller';
import { SupplierPaymentsService } from './services/supplier-payments.service';
import { SupplierPaymentsRepository } from './repositories/supplier-payments.repository';
import { SupplierPayment } from './entities/supplier-payment.entity';
import { SUPPLIER_PAYMENTS_REPOSITORY } from './interfaces/supplier-payments-repository.interface';
import { SuppliersModule } from '../suppliers/suppliers.module';
import { SupplierInvoicesModule } from '../supplier-invoices/supplier-invoices.module';
import { FinancialAccountsModule } from "../financial-accounts/financial-accounts.module";
import { CashboxModule } from "../cashbox/cashbox.module";
import { CashMovement } from "../cash-movements/entities/cash-movement.entity";
import { Cashbox } from "../cashbox/entities/cashbox.entity";
import { Supplier } from "../suppliers/entities/supplier.entity";
import { SupplierInvoice } from "../supplier-invoices/entities/supplier-invoice.entity";
import { SupplierInvoicePaymentApplication } from "../supplier-invoices/entities/supplier-invoice-payment-application.entity";
import { Receipt } from "../receipts/entities/receipt.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SupplierPayment,
      CashMovement,
      Cashbox,
      Supplier,
      SupplierInvoice,
      SupplierInvoicePaymentApplication,
      Receipt,
    ]),
    SuppliersModule,
    SupplierInvoicesModule,
    FinancialAccountsModule,
    CashboxModule,
  ],
  controllers: [SupplierPaymentsController],
  providers: [
    SupplierPaymentsService,
    { provide: SUPPLIER_PAYMENTS_REPOSITORY, useClass: SupplierPaymentsRepository },
  ],
  exports: [SupplierPaymentsService],
})
export class SupplierPaymentsModule {}
