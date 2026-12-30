import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  IPaymentsRepository,
  PAYMENTS_REPOSITORY,
  PaymentFilters,
} from "../interfaces/payments-repository.interface";

import {
  IPaymentInstallmentApplicationsRepository,
  PAYMENT_INSTALLMENT_APPLICATIONS_REPOSITORY,
} from "../interfaces/payment-installment-applications-repository.interface";

import { Payment } from "../entities/payment.entity";
import { PaymentInstallmentApplication } from "../entities/payment-installment-application.entity";

import { CreatePaymentDto } from "../dto/create-payment.dto";
import { ApplyPaymentDto } from "../dto/apply-payment.dto";

import { InstallmentsService } from "../../installments/services/installments.service";
import { RouteSheetItem } from "../../route-sheets/entities/route-sheet-item.entity";
import { RouteSheetItemResult } from "../../../common/enums/route-sheet-item-result.enum";

import { PaymentMethod } from "../../../common/enums/payment-method.enum";

import { JwtPayload } from "../../auth/interfaces/jwt-payload.interface";
import { DataSource, EntityManager } from "typeorm";

export interface RegisterCollectionPayment {
  societyId: string;
  staffId: string;
  amount: number;
  installmentId: string;
  routeSheetItemId: string;
  method?: PaymentMethod;
  applyTransferSurcharge?: boolean;
  notes?: string;
}

interface PaymentAmounts {
  amount: number;
  transferSurcharge: number;
  totalReceived: number;
  transferSurchargeApplied: boolean;
}

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PAYMENTS_REPOSITORY)
    private readonly paymentsRepo: IPaymentsRepository,

    @Inject(PAYMENT_INSTALLMENT_APPLICATIONS_REPOSITORY)
    private readonly applicationsRepo: IPaymentInstallmentApplicationsRepository,

    private readonly installmentsService: InstallmentsService,

    private readonly dataSource: DataSource,
  ) {}

  // ============================================================
  // CONSULTAS
  // ============================================================

  async findById(
    id: string,
    manager?: EntityManager,
    lock = false,
  ): Promise<Payment> {
    const payment = await this.paymentsRepo.findById(id, manager, lock);

    if (!payment) {
      throw new NotFoundException(`Pago ${id} no encontrado`);
    }

    return payment;
  }

  findBySale(saleId: string): Promise<Payment[]> {
    return this.paymentsRepo.findBySale(saleId);
  }

  findBySociety(
    societyId: string,
    filters?: PaymentFilters,
  ): Promise<Payment[]> {
    return this.paymentsRepo.findBySociety(societyId, filters);
  }

  findApplications(
    paymentId: string,
  ): Promise<PaymentInstallmentApplication[]> {
    return this.applicationsRepo.findByPayment(paymentId);
  }

  // ============================================================
  // REGISTRAR PAGO GENERAL
  // ============================================================

  async registerPayment(
    dto: CreatePaymentDto,
    user: JwtPayload,
  ): Promise<Payment> {
    const amounts = this.calculatePaymentAmounts(
      dto.amount,
      dto.method,
      dto.applyTransferSurcharge,
    );
    if (amounts.amount <= 0) {
      throw new BadRequestException("El monto cobrado debe ser mayor a cero");
    }

    return this.dataSource.transaction(async (manager) => {
      const payment = await this.paymentsRepo.create({
        societyId: user.societyId,
        clientId: dto.clientId,
        saleId: dto.saleId,
        staffId: user.sub,
        ...amounts,
        method: dto.method,
        paymentDate: new Date(),
        notes: dto.notes,
      }, manager);

      if (dto.installmentId) {
        await this.applyToInstallment(
          payment.paymentId,
          dto.installmentId,
          amounts.amount,
          manager,
        );
      }

      return payment;
    });
  }

  // ============================================================
  // PAGO DESDE HOJA DE RUTA
  // ============================================================

  async registerFromCollection(
    params: RegisterCollectionPayment,
    manager?: EntityManager,
  ): Promise<Payment> {
    const register = async (transactionManager: EntityManager) => {
      const routeSheetItem = await transactionManager
        .getRepository(RouteSheetItem)
        .findOne({
          where: { itemId: params.routeSheetItemId },
          lock: { mode: "pessimistic_write" },
        });

      if (!routeSheetItem) {
        throw new NotFoundException(
          `Ítem de hoja de ruta ${params.routeSheetItemId} no encontrado`,
        );
      }

      if (routeSheetItem.installmentId !== params.installmentId) {
        throw new ConflictException(
          "La cuota no coincide con el ítem de hoja de ruta",
        );
      }

      const amount = this.roundMoney(params.amount);

      if (amount <= 0) {
        throw new BadRequestException("El monto cobrado debe ser mayor a cero");
      }

      const method = params.method ?? PaymentMethod.CASH;
      const amounts = this.calculatePaymentAmounts(
        amount,
        method,
        params.applyTransferSurcharge,
      );
      const existingPayment =
        await this.paymentsRepo.findByRouteSheetItemId(
          params.routeSheetItemId,
          transactionManager,
        );

      if (existingPayment) {
          const applications = await this.applicationsRepo.findByPayment(
            existingPayment.paymentId,
            transactionManager,
          );
        const paymentMatchesRequest =
          Number(existingPayment.amount) === amounts.amount &&
          Number(existingPayment.transferSurcharge) ===
            amounts.transferSurcharge &&
          Number(existingPayment.totalReceived) === amounts.totalReceived &&
          existingPayment.method === method &&
          existingPayment.transferSurchargeApplied ===
            amounts.transferSurchargeApplied;

        const applicationMatchesPayment =
          applications.length === 1 &&
          applications[0].installmentId === params.installmentId &&
          this.roundMoney(Number(applications[0].appliedAmount)) ===
            this.roundMoney(Number(existingPayment.amount));

        if (!applicationMatchesPayment) {
          throw new ConflictException(
            "El cobro existente está incompleto y requiere conciliación antes de reintentar",
          );
        }

        if (!paymentMatchesRequest) {
          throw new ConflictException(
            "El ítem de hoja de ruta ya tiene registrado un cobro diferente",
          );
        }

        return existingPayment;
      }

      if (routeSheetItem.result !== RouteSheetItemResult.PENDING) {
        throw new ConflictException(
          "El ítem ya fue resuelto y no tiene un cobro asociado para reintentar",
        );
      }

      const total = await this.installmentsService.getTotalToCollect(
        params.installmentId,
        new Date(),
        transactionManager,
      );

      const installment = await this.installmentsService.findById(
        params.installmentId,
        transactionManager,
        true,
      );

      if (amount > total.totalToCollect) {
        throw new BadRequestException(
          `El monto cobrado (${amount}) supera el total pendiente de la cuota (${total.totalToCollect})`,
        );
      }

      const payment = await this.paymentsRepo.create({
        societyId: params.societyId,
        clientId: installment.clientId,
        saleId: installment.saleId,
        staffId: params.staffId,
        routeSheetItemId: params.routeSheetItemId,
        ...amounts,
        method,
        paymentDate: new Date(),
        notes: params.notes,
      }, transactionManager);

      await this.applyToInstallment(
        payment.paymentId,
        params.installmentId,
        amounts.amount,
        transactionManager,
      );

      return payment;
    };

    return manager ? register(manager) : this.dataSource.transaction(register);
  }

  // ============================================================
  // IMPUTACIÓN MANUAL DE PAGO
  // ============================================================

  async applyPayment(paymentId: string, dto: ApplyPaymentDto): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const payment = await this.findById(paymentId, manager, true);
      const alreadyApplied = await this.applicationsRepo.sumByPayment(
        paymentId,
        manager,
      );

      const requested = dto.applications.reduce(
        (sum, application) => sum + Number(application.amount),
        0,
      );

      if (
        this.roundMoney(alreadyApplied + requested) >
        this.roundMoney(Number(payment.amount))
      ) {
        throw new BadRequestException(
          "La suma imputada supera el monto disponible del pago",
        );
      }

      for (const application of dto.applications) {
        await this.applyToInstallment(
          paymentId,
          application.installmentId,
          application.amount,
          manager,
        );
      }
    });
  }

  // ============================================================
  // IMPUTAR A UNA CUOTA
  // ============================================================

  private async applyToInstallment(
    paymentId: string,
    installmentId: string,
    amount: number,
    manager: EntityManager,
  ): Promise<void> {
    const normalizedAmount = this.roundMoney(amount);

    if (normalizedAmount <= 0) {
      throw new BadRequestException("El monto imputado debe ser mayor a cero");
    }

    /*
     * IMPORTANTE:
     *
     * Ya no usamos solamente:
     *
     * amount - paidAmount
     *
     * porque ahora una cuota puede tener
     * capital + mora.
     */

    const total =
      await this.installmentsService.getTotalToCollect(
        installmentId,
        new Date(),
        manager,
      );

    if (normalizedAmount > this.roundMoney(total.totalToCollect)) {
      throw new BadRequestException(
        `El monto imputado (${normalizedAmount}) supera el total pendiente de la cuota (${total.totalToCollect})`,
      );
    }

    /*
     * InstallmentsService imputa:
     *
     * 1. mora
     * 2. capital
     */

    await this.installmentsService.payInstallment(
      installmentId,
      normalizedAmount,
      manager,
    );

    /*
     * appliedAmount representa
     * cuánto dinero de este Payment
     * fue destinado a esta cuota.
     *
     * Puede incluir:
     * mora + capital.
     */

    await this.applicationsRepo.create({
      paymentId,

      installmentId,

      appliedAmount: normalizedAmount,
    }, manager);
  }

  // ============================================================
  // DINERO
  // ============================================================

  private roundMoney(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private calculatePaymentAmounts(
    amount: number,
    method: PaymentMethod,
    applyTransferSurcharge?: boolean,
  ): PaymentAmounts {
    const baseAmount = this.roundMoney(amount);
    const transferSurchargeApplied =
      method === PaymentMethod.TRANSFER && applyTransferSurcharge !== false;
    const transferSurcharge = transferSurchargeApplied
      ? this.roundMoney(baseAmount * 0.21)
      : 0;

    return {
      amount: baseAmount,
      transferSurcharge,
      totalReceived: this.roundMoney(baseAmount + transferSurcharge),
      transferSurchargeApplied,
    };
  }
}
