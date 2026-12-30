import { BadRequestException, ConflictException, Injectable, Inject } from '@nestjs/common';
import { DataSource } from "typeorm";
import {
  ICashMovementsRepository, CASH_MOVEMENTS_REPOSITORY,
} from '../interfaces/cash-movements-repository.interface';
import { CashMovement } from '../entities/cash-movement.entity';
import { CreateCashMovementDto } from '../dto/create-cash-movement.dto';
import { CashboxService } from '../../cashbox/services/cashbox.service';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { CashboxStatus } from '../../../common/enums/cashbox-status.enum';
import { CashMovementType } from "../../../common/enums/cash-movement-type.enum";
import { Cashbox } from "../../cashbox/entities/cashbox.entity";
import { FinancialAccountsService } from "../../financial-accounts/services/financial-accounts.service";
import { CreateCashTransferDto } from "../dto/create-cash-transfer.dto";
import { FinancialAccount } from "../../financial-accounts/entities/financial-account.entity";

@Injectable()
export class CashMovementsService {
  constructor(
    @Inject(CASH_MOVEMENTS_REPOSITORY)
    private readonly cashMovementsRepo: ICashMovementsRepository,
    private readonly cashboxService: CashboxService,
    private readonly dataSource: DataSource,
    private readonly financialAccounts: FinancialAccountsService,
  ) {}

  async findByCashbox(
    cashboxId: string,
    societyId: string,
  ): Promise<CashMovement[]> {
    await this.cashboxService.findById(cashboxId, societyId);
    return this.cashMovementsRepo.findByCashbox(cashboxId);
  }

  findBySociety(societyId: string, from?: string, to?: string): Promise<CashMovement[]> {
    return this.cashMovementsRepo.findBySociety(societyId, from, to);
  }

  async create(dto: CreateCashMovementDto, user: JwtPayload): Promise<CashMovement> {
    if (dto.type === CashMovementType.TRANSFER) {
      throw new BadRequestException(
        "Las transferencias deben registrarse con cuenta de origen y destino",
      );
    }
    return this.dataSource.transaction(async (manager) => {
      const cashbox = await manager.getRepository(Cashbox).findOne({
        where: {
          cashboxId: dto.cashboxId,
          societyId: user.societyId,
          status: CashboxStatus.OPEN,
        },
        lock: { mode: "pessimistic_write" },
      });
      if (!cashbox) {
        throw new BadRequestException(
          "No se pueden registrar movimientos sin una caja abierta de la sociedad.",
        );
      }
      const account = await this.financialAccounts.lockActive(
        manager,
        dto.accountId,
        user.societyId,
      );
      if (dto.type === CashMovementType.EXPENSE) {
        const balance = await this.financialAccounts.getAccountBalance(
          manager,
          account.accountId,
          user.societyId,
        );
        if (balance < dto.amount) {
          throw new BadRequestException(
            "La cuenta financiera no tiene saldo suficiente para este egreso",
          );
        }
      }
      return manager.getRepository(CashMovement).save(
        manager.getRepository(CashMovement).create({
          cashboxId: cashbox.cashboxId,
          societyId: user.societyId,
          staffId: user.sub,
          accountId: account.accountId,
          destinationAccountId: null,
          type: dto.type,
          amount: dto.amount,
          concept: dto.concept.trim(),
          relatedPaymentId: dto.relatedPaymentId ?? null,
          relatedSupplierPaymentId: dto.relatedSupplierPaymentId ?? null,
          relatedClosureId: null,
          sourceType: null,
          sourceId: null,
        }),
      );
    });
  }

  async transfer(
    dto: CreateCashTransferDto,
    user: JwtPayload,
  ): Promise<CashMovement> {
    if (dto.sourceAccountId === dto.destinationAccountId) {
      throw new BadRequestException(
        "La cuenta de origen y destino deben ser diferentes",
      );
    }
    return this.dataSource.transaction(async (manager) => {
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:${dto.idempotencyKey}`,
      ]);
      const movementRepo = manager.getRepository(CashMovement);
      const existing = await movementRepo.findOne({
        where: {
          societyId: user.societyId,
          sourceType: "transfer",
          sourceId: dto.idempotencyKey,
        },
      });
      if (existing) {
        if (
          existing.accountId !== dto.sourceAccountId ||
          existing.destinationAccountId !== dto.destinationAccountId ||
          Number(existing.amount) !== dto.amount ||
          existing.concept !== dto.concept.trim()
        ) {
          throw new ConflictException(
            "La clave de idempotencia ya fue utilizada para otra transferencia",
          );
        }
        return existing;
      }

      const cashbox = await manager.getRepository(Cashbox).findOne({
        where: {
          cashboxId: dto.cashboxId,
          societyId: user.societyId,
          status: CashboxStatus.OPEN,
        },
        lock: { mode: "pessimistic_write" },
      });
      if (!cashbox) {
        throw new BadRequestException(
          "No se pueden registrar transferencias sin una caja abierta.",
        );
      }

      const orderedIds = [
        dto.sourceAccountId,
        dto.destinationAccountId,
      ].sort();
      const lockedAccounts = new Map<string, FinancialAccount>();
      for (const accountId of orderedIds) {
        lockedAccounts.set(
          accountId,
          await this.financialAccounts.lockActive(
            manager,
            accountId,
            user.societyId,
          ),
        );
      }
      const source = lockedAccounts.get(dto.sourceAccountId);
      const destination = lockedAccounts.get(dto.destinationAccountId);
      if (!source || !destination) {
        throw new BadRequestException("Las cuentas de transferencia no son válidas");
      }
      const sourceBalance = await this.financialAccounts.getAccountBalance(
        manager,
        source.accountId,
        user.societyId,
      );
      if (sourceBalance < dto.amount) {
        throw new BadRequestException(
          "La cuenta de origen no tiene saldo suficiente",
        );
      }

      return movementRepo.save(
        movementRepo.create({
          cashboxId: cashbox.cashboxId,
          societyId: user.societyId,
          staffId: user.sub,
          accountId: source.accountId,
          destinationAccountId: destination.accountId,
          type: CashMovementType.TRANSFER,
          amount: dto.amount,
          concept: dto.concept.trim(),
          relatedPaymentId: null,
          relatedSupplierPaymentId: null,
          relatedClosureId: null,
          sourceType: "transfer",
          sourceId: dto.idempotencyKey,
        }),
      );
    });
  }
}
