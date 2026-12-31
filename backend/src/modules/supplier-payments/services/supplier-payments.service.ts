import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { DataSource } from "typeorm";
import {
  ISupplierPaymentsRepository, SUPPLIER_PAYMENTS_REPOSITORY,
} from '../interfaces/supplier-payments-repository.interface';
import { SupplierPayment } from '../entities/supplier-payment.entity';
import { CreateSupplierPaymentDto } from '../dto/create-supplier-payment.dto';
import { ApplySupplierPaymentDto } from '../dto/apply-supplier-payment.dto';
import { SuppliersService } from '../../suppliers/services/suppliers.service';
import { SupplierInvoicesService } from '../../supplier-invoices/services/supplier-invoices.service';
import { SupplierInvoicePaymentApplication } from '../../supplier-invoices/entities/supplier-invoice-payment-application.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { FinancialAccountsService } from "../../financial-accounts/services/financial-accounts.service";
import { Cashbox } from "../../cashbox/entities/cashbox.entity";
import { CashboxStatus } from "../../../common/enums/cashbox-status.enum";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { CashMovement } from "../../cash-movements/entities/cash-movement.entity";
import { CashMovementType } from "../../../common/enums/cash-movement-type.enum";
import { SupplierInvoice } from "../../supplier-invoices/entities/supplier-invoice.entity";
import { SupplierInvoiceStatus } from "../../../common/enums/supplier-invoice-status.enum";
import { Receipt } from "../../receipts/entities/receipt.entity";

@Injectable()
export class SupplierPaymentsService {
  constructor(
    @Inject(SUPPLIER_PAYMENTS_REPOSITORY)
    private readonly supplierPaymentsRepo: ISupplierPaymentsRepository,
    private readonly suppliersService: SuppliersService,
    private readonly supplierInvoicesService: SupplierInvoicesService,
    private readonly dataSource: DataSource,
    private readonly financialAccounts: FinancialAccountsService,
  ) {}

  async findById(id: string, societyId: string): Promise<SupplierPayment> {
    if (!societyId) throw new ForbiddenException('Seleccioná una sociedad');
    const payment = await this.supplierPaymentsRepo.findById(id, societyId);
    if (!payment) throw new NotFoundException(`Pago a proveedor ${id} no encontrado`);
    return payment;
  }

  findBySociety(societyId: string, from?: string, to?: string): Promise<SupplierPayment[]> {
    return this.supplierPaymentsRepo.findBySociety(societyId, from, to);
  }

  async create(dto: CreateSupplierPaymentDto, user: JwtPayload): Promise<SupplierPayment> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:supplier-payment:${dto.idempotencyKey}`,
      ]);
      const payments = manager.getRepository(SupplierPayment);
      const existing = await payments.findOne({
        where: {
          societyId: user.societyId,
          idempotencyKey: dto.idempotencyKey,
        },
      });
      if (existing) {
        if (
          existing.supplierId !== dto.supplierId ||
          existing.accountId !== dto.accountId ||
          Number(existing.amount) !== dto.amount ||
          existing.method !== dto.method ||
          (existing.notes ?? "") !== (dto.notes?.trim() ?? "")
        ) {
          throw new ConflictException(
            "La clave de idempotencia ya fue utilizada para otro pago",
          );
        }
        if (dto.supplierInvoiceId) {
          const application = await manager
            .getRepository(SupplierInvoicePaymentApplication)
            .findOne({
              where: {
                supplierPaymentId: existing.supplierPaymentId,
                supplierInvoiceId: dto.supplierInvoiceId,
              },
            });
          if (!application) {
            throw new ConflictException(
              "La clave de idempotencia ya fue utilizada con otra factura",
            );
          }
        }
        return existing;
      }

      const supplier = await manager.getRepository(Supplier).findOne({
        where: {
          supplierId: dto.supplierId,
          societyId: user.societyId,
          active: true,
        },
        lock: { mode: "pessimistic_write" },
      });
      if (!supplier) {
        throw new NotFoundException(
          "El proveedor no existe, está inactivo o pertenece a otra sociedad",
        );
      }
      const cashbox = await manager.getRepository(Cashbox).findOne({
        where: { societyId: user.societyId, status: CashboxStatus.OPEN },
        lock: { mode: "pessimistic_write" },
      });
      if (!cashbox) {
        throw new BadRequestException(
          "Debe existir una caja abierta para registrar pagos a proveedores",
        );
      }
      const account = await this.financialAccounts.lockActive(
        manager,
        dto.accountId,
        user.societyId,
      );
      if (!this.financialAccounts.isCompatible(account.type, dto.method)) {
        throw new BadRequestException(
          "La cuenta seleccionada no es compatible con el medio de pago",
        );
      }
      const accountBalance = await this.financialAccounts.getAccountBalance(
        manager,
        account.accountId,
        user.societyId,
      );
      if (accountBalance < dto.amount) {
        throw new BadRequestException(
          "La cuenta seleccionada no tiene saldo suficiente",
        );
      }

      let invoice: SupplierInvoice | null = null;
      let invoicePreviouslyApplied = 0;
      if (dto.supplierInvoiceId) {
        invoice = await manager.getRepository(SupplierInvoice).findOne({
          where: {
            supplierInvoiceId: dto.supplierInvoiceId,
            supplierId: supplier.supplierId,
            societyId: user.societyId,
          },
          lock: { mode: "pessimistic_write" },
        });
        if (!invoice) {
          throw new NotFoundException(
            "La factura no existe, no pertenece al proveedor o corresponde a otra sociedad",
          );
        }
        if (invoice.status === SupplierInvoiceStatus.CANCELLED) {
          throw new BadRequestException(
            "No se puede imputar un pago a una factura anulada",
          );
        }
        const appliedRaw = await manager
          .getRepository(SupplierInvoicePaymentApplication)
          .createQueryBuilder("application")
          .select("COALESCE(SUM(application.applied_amount), 0)", "sum")
          .where("application.supplier_invoice_id = :invoiceId", {
            invoiceId: invoice.supplierInvoiceId,
          })
          .getRawOne<{ sum: string }>();
        const applied = Number(appliedRaw?.sum ?? 0);
        const remaining = Number(invoice.totalAmount) - applied;
        if (dto.amount > remaining) {
          throw new BadRequestException(
            `El monto supera el saldo pendiente de la factura (${remaining})`,
          );
        }
        invoicePreviouslyApplied = applied;
      }

      const payment = await payments.save(
        payments.create({
          supplierId: supplier.supplierId,
          societyId: user.societyId,
          staffId: user.sub,
          accountId: account.accountId,
          idempotencyKey: dto.idempotencyKey,
          amount: dto.amount,
          method: dto.method,
          paymentDate: new Date(),
          notes: dto.notes?.trim() || null,
        }),
      );

      await manager.getRepository(CashMovement).save(
        manager.getRepository(CashMovement).create({
          cashboxId: cashbox.cashboxId,
          societyId: user.societyId,
          staffId: user.sub,
          accountId: account.accountId,
          destinationAccountId: null,
          type: CashMovementType.EXPENSE,
          amount: dto.amount,
          concept: `Pago a proveedor ${supplier.name}`,
          relatedPaymentId: null,
          relatedSupplierPaymentId: payment.supplierPaymentId,
          relatedClosureId: null,
          sourceType: "supplier_payment",
          sourceId: payment.supplierPaymentId,
        }),
      );

      if (invoice) {
        await manager.getRepository(SupplierInvoicePaymentApplication).save(
          manager.getRepository(SupplierInvoicePaymentApplication).create({
            supplierPaymentId: payment.supplierPaymentId,
            supplierInvoiceId: invoice.supplierInvoiceId,
            appliedAmount: dto.amount,
          }),
        );
        const applied = invoicePreviouslyApplied + dto.amount;
        const status =
          applied >= Number(invoice.totalAmount)
            ? SupplierInvoiceStatus.PAID
            : SupplierInvoiceStatus.PARTIALLY_PAID;
        await manager.getRepository(SupplierInvoice).update(
          { supplierInvoiceId: invoice.supplierInvoiceId },
          { status },
        );
      }

      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:receipt-source:supplier-payment:${payment.supplierPaymentId}`,
      ]);
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:receipt-number`,
      ]);
      const lastNumberRaw = await manager
        .getRepository(Receipt)
        .createQueryBuilder("receipt")
        .select("COALESCE(MAX(receipt.receipt_number), 0)", "max")
        .where("receipt.society_id = :societyId", {
          societyId: user.societyId,
        })
        .getRawOne<{ max: string }>();
      await manager.getRepository(Receipt).save(
        manager.getRepository(Receipt).create({
          societyId: user.societyId,
          receiptNumber: Number(lastNumberRaw?.max ?? 0) + 1,
          paymentId: null,
          supplierPaymentId: payment.supplierPaymentId,
          accountId: account.accountId,
          accountName: account.name,
          amount: dto.amount,
          issuedAt: new Date(),
        }),
      );
      return payment;
    });
  }

  async findApplications(supplierPaymentId: string, societyId: string): Promise<SupplierInvoicePaymentApplication[]> {
    await this.findById(supplierPaymentId, societyId);
    return this.supplierInvoicesService.findApplicationsByPayment(supplierPaymentId);
  }

  async applyPayment(supplierPaymentId: string, dto: ApplySupplierPaymentDto, societyId: string): Promise<void> {
    const payment = await this.findById(supplierPaymentId, societyId);
    const invoices = this.dataSource.getRepository(SupplierInvoice);
    for (const application of dto.applications) {
      const invoice = await invoices.findOne({
        where: {
          supplierInvoiceId: application.supplierInvoiceId,
          societyId,
          supplierId: payment.supplierId,
        },
      });
      if (!invoice) {
        throw new NotFoundException('La factura no existe, no pertenece al proveedor o corresponde a otra sociedad');
      }
    }
    const alreadyApplied = await this.supplierInvoicesService.sumAppliedByPayment(supplierPaymentId);
    const requested = dto.applications.reduce((sum, a) => sum + a.amount, 0);

    if (alreadyApplied + requested > Number(payment.amount)) {
      throw new BadRequestException('La suma imputada supera el monto disponible del pago');
    }

    for (const application of dto.applications) {
      await this.supplierInvoicesService.applyPayment(
        supplierPaymentId, application.supplierInvoiceId, application.amount,
      );
    }
  }

  async getSupplierSummary(supplierId: string, societyId: string): Promise<{ supplierId: string; totalPaid: number; payments: SupplierPayment[] }> {
    await this.suppliersService.findByIdInSociety(supplierId, societyId);
    const payments = await this.supplierPaymentsRepo.findBySupplier(supplierId, societyId);
    const totalPaid = await this.supplierPaymentsRepo.sumBySupplier(supplierId, societyId);
    return { supplierId, totalPaid, payments };
  }
}
