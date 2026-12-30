import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { CashMovementType } from "../../../common/enums/cash-movement-type.enum";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { CASH_MOVEMENTS_REPOSITORY } from "../interfaces/cash-movements-repository.interface";
import { CashboxService } from "../../cashbox/services/cashbox.service";
import { Cashbox } from "../../cashbox/entities/cashbox.entity";
import { CashMovement } from "../entities/cash-movement.entity";
import { DataSource } from "typeorm";
import { FinancialAccountsService } from "../../financial-accounts/services/financial-accounts.service";
import { CashMovementsService } from "./cash-movements.service";

describe("CashMovementsService", () => {
  const movementsRepository = {
    create: jest.fn(),
    findByCashbox: jest.fn(),
    findBySociety: jest.fn(),
  };
  const cashboxService = {
    findById: jest.fn(),
  };
  const cashboxRepository = { findOne: jest.fn() };
  const movementRepository = { create: jest.fn(), save: jest.fn() };
  const repositories = new Map<Function, object>([
    [Cashbox, cashboxRepository],
    [CashMovement, movementRepository],
  ]);
  const manager = {
    getRepository: jest.fn((entity: Function) => repositories.get(entity)),
  };
  const dataSource = {
    transaction: jest.fn((operation: (manager: object) => Promise<unknown>) =>
      operation(manager),
    ),
  };
  const financialAccounts = {
    lockActive: jest.fn(),
    getAccountBalance: jest.fn(),
  };
  let service: CashMovementsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CashMovementsService,
        { provide: CASH_MOVEMENTS_REPOSITORY, useValue: movementsRepository },
        { provide: CashboxService, useValue: cashboxService },
        { provide: DataSource, useValue: dataSource },
        { provide: FinancialAccountsService, useValue: financialAccounts },
      ],
    }).compile();
    service = module.get(CashMovementsService);
  });

  it("only lists movements after verifying the cashbox belongs to the society", async () => {
    cashboxService.findById.mockResolvedValue({
      cashboxId: "cashbox",
      societyId: "society",
    });

    await service.findByCashbox("cashbox", "society");

    expect(cashboxService.findById).toHaveBeenCalledWith(
      "cashbox",
      "society",
    );
    expect(movementsRepository.findByCashbox).toHaveBeenCalledWith("cashbox");
  });

  it("does not allow movements to be added without an open cashbox", async () => {
    cashboxRepository.findOne.mockResolvedValue(null);

    await expect(
      service.create(
        {
          cashboxId: "cashbox",
          accountId: "account",
          type: CashMovementType.INCOME,
          amount: 10,
          concept: "Ingreso",
        },
        {
          sub: "staff",
          email: "staff@example.test",
          role: StaffRole.ADMIN,
          societyId: "society",
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(movementRepository.save).not.toHaveBeenCalled();
  });
});
