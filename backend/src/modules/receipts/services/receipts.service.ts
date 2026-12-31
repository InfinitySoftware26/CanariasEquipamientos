import { Injectable, Inject, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { IReceiptsRepository, RECEIPTS_REPOSITORY } from '../interfaces/receipts-repository.interface';
import { Receipt } from '../entities/receipt.entity';
import { CreateReceiptDto } from '../dto/create-receipt.dto';
import { buildReceiptPdf } from '../utils/receipt-pdf.util';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { DataSource } from "typeorm";
import { Payment } from "../../payments/entities/payment.entity";
import { SupplierPayment } from "../../supplier-payments/entities/supplier-payment.entity";
import { FinancialAccount } from "../../financial-accounts/entities/financial-account.entity";

@Injectable()
export class ReceiptsService {
  constructor(
    @Inject(RECEIPTS_REPOSITORY)
    private readonly receiptsRepo: IReceiptsRepository,
    private readonly dataSource: DataSource,
  ) {}

  async findById(id: string, societyId: string): Promise<Receipt> {
    if (!societyId) throw new ForbiddenException('Seleccioná una sociedad');
    const receipt = await this.receiptsRepo.findById(id, societyId);
    if (!receipt) throw new NotFoundException(`Recibo ${id} no encontrado`);
    return receipt;
  }

  findBySociety(societyId: string): Promise<Receipt[]> {
    return this.receiptsRepo.findBySociety(societyId);
  }

  async create(dto: CreateReceiptDto, user: JwtPayload): Promise<Receipt> {
    if (!dto.paymentId && !dto.supplierPaymentId) {
      throw new BadRequestException('Debe indicar paymentId o supplierPaymentId');
    }
    if (dto.paymentId && dto.supplierPaymentId) {
      throw new BadRequestException('Un recibo no puede asociarse a un pago de cliente y a un pago a proveedor a la vez');
    }

    return this.dataSource.transaction(async (manager) => {
      const sourceId = dto.paymentId ?? dto.supplierPaymentId!;
      const sourceType = dto.paymentId ? "client-payment" : "supplier-payment";
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:receipt-source:${sourceType}:${sourceId}`,
      ]);
      const repository = manager.getRepository(Receipt);
      const existing = await repository.findOne({
        where: dto.paymentId
          ? { societyId: user.societyId, paymentId: dto.paymentId }
          : { societyId: user.societyId, supplierPaymentId: dto.supplierPaymentId },
      });
      if (existing) {
        if (Number(existing.amount) !== Number(dto.amount)) {
          throw new BadRequestException(
            "El pago ya tiene un recibo emitido con otro importe",
          );
        }
        return existing;
      }

      let amount: number;
      let accountId: string | null = null;
      let accountName: string | null = null;
      if (dto.paymentId) {
        const payment = await manager.getRepository(Payment).findOne({
          where: { paymentId: dto.paymentId, societyId: user.societyId },
        });
        if (!payment) throw new NotFoundException("Pago de cliente no encontrado");
        amount = Number(payment.totalReceived || payment.amount);
      } else {
        const payment = await manager
          .getRepository(SupplierPayment)
          .findOne({
            where: {
              supplierPaymentId: dto.supplierPaymentId,
              societyId: user.societyId,
            },
          });
        if (!payment) throw new NotFoundException("Pago a proveedor no encontrado");
        amount = Number(payment.amount);
        accountId = payment.accountId;
        const account = await manager
          .getRepository(FinancialAccount)
          .findOne({ where: { accountId, societyId: user.societyId } });
        accountName = account?.name ?? null;
      }
      if (Number(dto.amount) !== amount) {
        throw new BadRequestException(
          `El importe del recibo debe coincidir con el pago (${amount})`,
        );
      }

      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:receipt-number`,
      ]);
      const lastNumber = await this.receiptsRepo.findLastNumberForSociety(
        user.societyId,
      );
      return repository.save(
        repository.create({
          societyId: user.societyId,
          receiptNumber: lastNumber + 1,
          paymentId: dto.paymentId ?? null,
          supplierPaymentId: dto.supplierPaymentId ?? null,
          accountId,
          accountName,
          amount,
          issuedAt: new Date(),
        }),
      );
    });
  }

  async generatePdf(id: string, societyId: string): Promise<Buffer> {
    const receipt = await this.findById(id, societyId);
    return buildReceiptPdf(receipt);
  }
}
