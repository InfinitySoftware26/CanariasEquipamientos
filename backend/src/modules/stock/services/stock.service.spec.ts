import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { Product } from "../../products/entities/product.entity";
import { SaleProduct } from "../../sales/entities/sale-product.entity";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { PurchaseOrder } from "../entities/purchase-order.entity";
import { PurchaseOrderItem } from "../entities/purchase-order-item.entity";
import { StockBalance } from "../entities/stock-balance.entity";
import { StockMovement } from "../entities/stock-movement.entity";
import { StockRequirement } from "../entities/stock-requirement.entity";
import { StockMovementType } from "../enums/stock-movement-type.enum";
import { StockService } from "./stock.service";

describe("StockService delivery integration", () => {
  const saleProducts = { find: jest.fn() };
  const productRepo = { findOne: jest.fn() };
  const movementRepo = { findOne: jest.fn(), create: jest.fn(), save: jest.fn() };
  const balanceRepo = {
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      orIgnore: jest.fn().mockReturnThis(),
      execute: jest.fn(),
    })),
  };
  const requirementRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const repositories = new Map<Function, object>();
  const transactionManager = {
    getRepository: jest.fn((entity: Function) => repositories.get(entity)),
  };
  const dataSource = { transaction: jest.fn() };
  let service: StockService;

  beforeEach(async () => {
    jest.clearAllMocks();
    repositories.set(Product, productRepo);
    repositories.set(SaleProduct, saleProducts);
    repositories.set(StockMovement, movementRepo);
    repositories.set(StockBalance, balanceRepo);
    repositories.set(StockRequirement, requirementRepo);
    saleProducts.find.mockResolvedValue([
      {
        saleProductId: "sale-product",
        productId: "product",
        quantity: 2,
      },
    ]);
    movementRepo.findOne.mockResolvedValue(null);
    movementRepo.create.mockImplementation((movement) => movement);
    movementRepo.save.mockImplementation(async (movement) => movement);
    requirementRepo.findOne.mockResolvedValue({
      reservedQuantity: 2,
      status: "ready",
    });
    requirementRepo.save.mockImplementation(async (requirement) => requirement);
    balanceRepo.findOne.mockResolvedValue({
      quantity: 2,
    });
    balanceRepo.save.mockImplementation(async (balance) => balance);
    dataSource.transaction.mockImplementation(
      async (operation: (manager: object) => Promise<void>) =>
        operation(transactionManager),
    );

    const module = await Test.createTestingModule({
      providers: [
        StockService,
        { provide: DataSource, useValue: dataSource },
        { provide: getRepositoryToken(Product), useValue: {} },
        { provide: getRepositoryToken(StockBalance), useValue: balanceRepo },
        { provide: getRepositoryToken(StockMovement), useValue: movementRepo },
        {
          provide: getRepositoryToken(StockRequirement),
          useValue: requirementRepo,
        },
        { provide: getRepositoryToken(PurchaseOrder), useValue: {} },
      ],
    }).compile();
    service = module.get(StockService);
  });

  it("rejects delivery when the reserved stock would become negative", async () => {
    requirementRepo.findOne.mockResolvedValue({
      reservedQuantity: 2,
      status: "ready",
    });
    balanceRepo.findOne.mockResolvedValue({ quantity: 1 });

    await expect(
      service.consumeSaleDelivery("sale", "society", "collector"),
    ).rejects.toThrow("Stock insuficiente");
    expect(balanceRepo.save).not.toHaveBeenCalled();
    expect(movementRepo.save).not.toHaveBeenCalled();
  });

  it("creates one outgoing movement and reduces stock for the delivered quantity", async () => {
    await service.consumeSaleDelivery("sale", "society", "collector");

    expect(balanceRepo.save).toHaveBeenCalledWith({ quantity: 0 });
    expect(movementRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: "product",
        societyId: "society",
        staffId: "collector",
        type: "expense",
        quantity: 2,
        sourceType: "sale_delivery",
        sourceId: "sale-product",
      }),
    );
  });

  it("does not debit stock again when the delivery movement already exists", async () => {
    movementRepo.findOne.mockResolvedValue({ stockMovementId: "movement" });

    await service.consumeSaleDelivery("sale", "society", "collector");

    expect(balanceRepo.findOne).not.toHaveBeenCalled();
    expect(balanceRepo.save).not.toHaveBeenCalled();
    expect(movementRepo.save).not.toHaveBeenCalled();
  });

  it("reserves newly received stock for the oldest open requirements first", async () => {
    const needs = [
      {
        stockRequirementId: "need-oldest",
        requestedQuantity: 2,
        reservedQuantity: 0,
        orderedQuantity: 0,
        status: "pending",
      },
      {
        stockRequirementId: "need-newest",
        requestedQuantity: 2,
        reservedQuantity: 0,
        orderedQuantity: 0,
        status: "pending",
      },
    ];
    const balance = { quantity: 0 };
    productRepo.findOne.mockResolvedValue({
      productId: "product",
      status: "active",
      isReturned: false,
    });
    balanceRepo.findOne.mockResolvedValue(balance);
    requirementRepo.find.mockResolvedValue(needs);
    requirementRepo.findOne.mockImplementation(
      ({ where }: { where: { stockRequirementId: string } }) =>
        Promise.resolve(
          needs.find(
            (need) => need.stockRequirementId === where.stockRequirementId,
          ),
        ),
    );

    await service.createManualMovement(
      {
        productId: "product",
        type: StockMovementType.INCOME,
        quantity: 3,
        notes: "Recepción manual",
      },
      "society",
      "admin",
    );

    expect(needs.map((need) => need.reservedQuantity)).toEqual([2, 1]);
    expect(needs.map((need) => need.status)).toEqual(["ready", "pending"]);
  });
});
