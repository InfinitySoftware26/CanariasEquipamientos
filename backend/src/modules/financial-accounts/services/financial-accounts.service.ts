import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { PaymentMethod } from "../../../common/enums/payment-method.enum";
import { CreateFinancialAccountDto } from "../dto/create-financial-account.dto";
import { FinancialAccount } from "../entities/financial-account.entity";
import { FinancialAccountType } from "../enums/financial-account-type.enum";

@Injectable()
export class FinancialAccountsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(FinancialAccount)
    private readonly accounts: Repository<FinancialAccount>,
  ) {}

  async findBySociety(
    societyId: string,
    activeOnly = false,
    method?: PaymentMethod,
  ) {
    const accounts = await this.accounts.find({
      where: { societyId, ...(activeOnly ? { isActive: true } : {}) },
      order: { name: "ASC" },
    });
    const balances = await this.getBalances(societyId);
    return accounts
      .filter((account) => !method || this.isCompatible(account.type, method))
      .map((account) => ({
        ...account,
        balance: balances.get(account.accountId) ?? Number(account.initialBalance),
        compatible: !method || this.isCompatible(account.type, method),
      }));
  }

  async create(dto: CreateFinancialAccountDto, societyId: string) {
    const name = dto.name.trim();
    return this.dataSource.transaction(async (manager) => {
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        `${societyId}:financial-account-name:${name.toLocaleLowerCase()}`,
      ]);
      const repository = manager.getRepository(FinancialAccount);
      const duplicate = await repository
        .createQueryBuilder("account")
        .where("account.society_id = :societyId", { societyId })
        .andWhere("LOWER(account.name) = LOWER(:name)", { name })
        .getOne();
      if (duplicate) {
        throw new ConflictException("Ya existe una cuenta con ese nombre");
      }
      return repository.save(
        repository.create({
          societyId,
          name,
          type: dto.type,
          initialBalance: 0,
          isActive: true,
        }),
      );
    });
  }

  async update(
    accountId: string,
    societyId: string,
    isActive: boolean,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(FinancialAccount);
      const account = await repository.findOne({
        where: { accountId, societyId },
        lock: { mode: "pessimistic_write" },
      });
      if (!account) {
        throw new NotFoundException("Cuenta financiera no encontrada");
      }
      if (!isActive) {
        const balance = await this.getAccountBalance(
          manager,
          accountId,
          societyId,
        );
        if (balance !== 0) {
          throw new ConflictException(
            "No se puede desactivar una cuenta con saldo distinto de cero",
          );
        }
      }
      await repository.update({ accountId, societyId }, { isActive });
    });
  }

  async getSummary(societyId: string) {
    const accounts = await this.findBySociety(societyId);
    return {
      accounts,
      totalBalance: await this.getSocietyBalance(societyId),
    };
  }

  async lockActive(
    manager: EntityManager,
    accountId: string,
    societyId: string,
  ): Promise<FinancialAccount> {
    const account = await manager.getRepository(FinancialAccount).findOne({
      where: { accountId, societyId, isActive: true },
      lock: { mode: "pessimistic_write" },
    });
    if (!account) {
      throw new NotFoundException(
        "La cuenta no existe, está inactiva o pertenece a otra sociedad",
      );
    }
    return account;
  }

  async getAccountBalance(
    manager: EntityManager,
    accountId: string,
    societyId: string,
  ): Promise<number> {
    const rows = await manager.query(
      `
        SELECT account.initial_balance
          + COALESCE(SUM(
              CASE
                WHEN movement.type = 'income' THEN movement.amount
                WHEN movement.type = 'expense' THEN -movement.amount
                WHEN movement.type = 'transfer' AND movement.account_id = account.account_id AND movement.destination_account_id IS NOT NULL THEN -movement.amount
                WHEN movement.type = 'transfer' AND movement.destination_account_id = account.account_id THEN movement.amount
                ELSE 0
              END
            ), 0) AS balance
        FROM public."FINANCIAL_ACCOUNTS" account
        LEFT JOIN public."CASH_MOVEMENTS" movement
          ON movement.society_id = account.society_id
         AND (movement.account_id = account.account_id
           OR movement.destination_account_id = account.account_id)
        WHERE account.account_id = $1 AND account.society_id = $2
        GROUP BY account.account_id, account.initial_balance
      `,
      [accountId, societyId],
    );
    if (!rows[0]) throw new NotFoundException("Cuenta financiera no encontrada");
    return Number(rows[0].balance);
  }

  async getSocietyBalance(societyId: string): Promise<number> {
    const rows = await this.dataSource.query(
      `
        SELECT COALESCE(SUM(account.initial_balance), 0)
          + COALESCE(SUM(movement_delta.amount), 0) AS balance
        FROM public."FINANCIAL_ACCOUNTS" account
        LEFT JOIN LATERAL (
          SELECT SUM(
            CASE
              WHEN movement.type = 'income' THEN movement.amount
              WHEN movement.type = 'expense' THEN -movement.amount
              WHEN movement.type = 'transfer' AND movement.account_id = account.account_id AND movement.destination_account_id IS NOT NULL THEN -movement.amount
              WHEN movement.type = 'transfer' AND movement.destination_account_id = account.account_id THEN movement.amount
              ELSE 0
            END
          ) AS amount
          FROM public."CASH_MOVEMENTS" movement
          WHERE movement.society_id = account.society_id
            AND (movement.account_id = account.account_id
              OR movement.destination_account_id = account.account_id)
        ) movement_delta ON true
        WHERE account.society_id = $1
      `,
      [societyId],
    );
    return Number(rows[0]?.balance ?? 0);
  }

  isCompatible(type: FinancialAccountType, method: PaymentMethod): boolean {
    if (method === PaymentMethod.MIXED) return true;
    if (method === PaymentMethod.CASH) {
      return type === FinancialAccountType.CASH || type === FinancialAccountType.FUND;
    }
    return (
      type === FinancialAccountType.BANK ||
      type === FinancialAccountType.DIGITAL
    );
  }

  private async getBalances(societyId: string): Promise<Map<string, number>> {
    const rows = await this.dataSource.query(
      `
        SELECT account.account_id,
          account.initial_balance
          + COALESCE(SUM(
              CASE
                WHEN movement.type = 'income' THEN movement.amount
                WHEN movement.type = 'expense' THEN -movement.amount
                WHEN movement.type = 'transfer' AND movement.account_id = account.account_id AND movement.destination_account_id IS NOT NULL THEN -movement.amount
                WHEN movement.type = 'transfer' AND movement.destination_account_id = account.account_id THEN movement.amount
                ELSE 0
              END
            ), 0) AS balance
        FROM public."FINANCIAL_ACCOUNTS" account
        LEFT JOIN public."CASH_MOVEMENTS" movement
          ON movement.society_id = account.society_id
         AND (movement.account_id = account.account_id
           OR movement.destination_account_id = account.account_id)
        WHERE account.society_id = $1
        GROUP BY account.account_id, account.initial_balance
      `,
      [societyId],
    );
    return new Map(
      rows.map((row: { account_id: string; balance: string }) => [
        row.account_id,
        Number(row.balance),
      ]),
    );
  }
}
