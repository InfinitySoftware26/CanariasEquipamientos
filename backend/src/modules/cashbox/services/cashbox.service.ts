import { Injectable, Inject, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DataSource, EntityManager } from "typeorm";
import { ICashboxRepository, CASHBOX_REPOSITORY } from '../interfaces/cashbox-repository.interface';
import { Cashbox } from '../entities/cashbox.entity';
import { CashMovement } from '../../cash-movements/entities/cash-movement.entity';
import { OpenCashboxDto } from '../dto/open-cashbox.dto';
import { CloseCashboxDto } from '../dto/close-cashbox.dto';
import { CashboxStatus } from '../../../common/enums/cashbox-status.enum';
import { CashMovementType } from '../../../common/enums/cash-movement-type.enum';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Injectable()
export class CashboxService {
  constructor(
    @Inject(CASHBOX_REPOSITORY)
    private readonly cashboxRepo: ICashboxRepository,
    @InjectRepository(CashMovement)
    private readonly cashMovementRepo: Repository<CashMovement>,
    private readonly dataSource: DataSource,
  ) {}

  findBySociety(societyId: string): Promise<Cashbox[]> {
    return this.cashboxRepo.findBySociety(societyId);
  }

  async findById(id: string, societyId?: string): Promise<Cashbox> {
    const cashbox = await this.cashboxRepo.findById(id);
    if (!cashbox || (societyId && cashbox.societyId !== societyId)) {
      throw new NotFoundException(`Caja ${id} no encontrada`);
    }
    return cashbox;
  }

  async findOpen(societyId: string): Promise<Cashbox> {
    const cashbox = await this.cashboxRepo.findOpenForSociety(societyId);
    if (!cashbox) throw new NotFoundException('No hay una caja abierta para esta sociedad');
    return cashbox;
  }

  async open(dto: OpenCashboxDto, user: JwtPayload): Promise<Cashbox> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${user.societyId}:cashbox-open`,
      ]);
      const repository = manager.getRepository(Cashbox);
      const existing = await repository.findOne({
        where: { societyId: user.societyId, status: CashboxStatus.OPEN },
      });
      if (existing) {
        throw new ConflictException(
          "Ya existe una caja abierta para esta sociedad",
        );
      }
      const previousClosed = await repository.findOne({
        where: { societyId: user.societyId, status: CashboxStatus.CLOSED },
        order: { openingDate: "DESC", createdAt: "DESC" },
      });
      const openingBalance = previousClosed
        ? previousClosed.closingBalance == null
          ? await this.calculateBalance(manager, previousClosed)
          : Number(previousClosed.closingBalance)
        : 0;
      return repository.save(
        repository.create({
          societyId: user.societyId,
          staffId: user.sub,
          openingDate: new Date(),
          openingBalance,
          status: CashboxStatus.OPEN,
          notes: dto.notes,
        }),
      );
    });
  }

  async close(
    id: string,
    dto: CloseCashboxDto,
    societyId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Cashbox);
      const cashbox = await repository.findOne({
        where: { cashboxId: id, societyId },
        lock: { mode: "pessimistic_write" },
      });
      if (!cashbox) throw new NotFoundException(`Caja ${id} no encontrada`);
      if (cashbox.status !== CashboxStatus.OPEN) {
        throw new BadRequestException('La caja ya se encuentra cerrada');
      }
      const systemBalance = await this.calculateBalance(manager, cashbox);
      const declaredBalance = Math.round(
        (Number(dto.closingBalance) + Number.EPSILON) * 100,
      ) / 100;
      if (declaredBalance !== systemBalance) {
        throw new BadRequestException(
          `El saldo declarado (${declaredBalance}) debe coincidir con el calculado (${systemBalance})`,
        );
      }
      await repository.update(
        { cashboxId: id, societyId },
        {
          status: CashboxStatus.CLOSED,
          closedAt: new Date(),
          closingBalance: systemBalance,
          notes: dto.notes ?? cashbox.notes,
        },
      );
    });
  }

  /**
   * El saldo de la caja diaria refleja el total social; las transferencias
   * internas no alteran el total declarado al cierre.
   */
  async getBalance(
    id: string,
    societyId?: string,
  ): Promise<{
    openingBalance: number;
    systemBalance: number;
    declaredClosingBalance: number | null;
  }> {
    const cashbox = await this.findById(id, societyId);

    const movements = await this.cashMovementRepo.find({ where: { cashboxId: id } });
    const net = movements.reduce((sum, m) => {
      const amount = Number(m.amount);
      if (m.type === CashMovementType.INCOME) return sum + amount;
      if (m.type === CashMovementType.EXPENSE) return sum - amount;
      return sum;
    }, 0);

    return {
      openingBalance: Number(cashbox.openingBalance),
      systemBalance: this.roundMoney(Number(cashbox.openingBalance) + net),
      declaredClosingBalance: cashbox.closingBalance != null ? Number(cashbox.closingBalance) : null,
    };
  }

  private async calculateBalance(
    manager: EntityManager,
    cashbox: Cashbox,
  ): Promise<number> {
    const movements = await manager.getRepository(CashMovement).find({
      where: { cashboxId: cashbox.cashboxId },
    });
    const net = movements.reduce((sum, movement) => {
      const amount = Number(movement.amount);
      if (movement.type === CashMovementType.INCOME) return sum + amount;
      if (movement.type === CashMovementType.EXPENSE) return sum - amount;
      return sum;
    }, 0);
    return this.roundMoney(Number(cashbox.openingBalance) + net);
  }

  private roundMoney(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }
}
