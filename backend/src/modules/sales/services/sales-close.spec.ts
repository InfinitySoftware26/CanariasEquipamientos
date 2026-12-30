import "reflect-metadata";

import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";

import { InstallmentStatus } from "../../../common/enums/installment-status.enum";
import { SaleStatus } from "../../../common/enums/sale-status.enum";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { ValidationStatus } from "../../../common/enums/validation-status.enum";
import { ValidationStep } from "../../../common/enums/validation-step.enum";
import { ROLES_KEY } from "../../../common/decorators/roles.decorator";
import { FinancingService } from "../../financing/services/financing.service";
import { Installment } from "../../installments/entities/installment.entity";
import { Society } from "../../societies/entities/society.entity";
import { SalesController } from "../controllers/sales.controller";
import { SaleProduct } from "../entities/sale-product.entity";
import { DELIVERY_ATTEMPTS_REPOSITORY } from "../interfaces/delivery-attempts-repository.interface";
import { SALE_HISTORY_REPOSITORY } from "../interfaces/sale-history-repository.interface";
import { SALES_REPOSITORY } from "../interfaces/sales-repository.interface";
import { SALE_VALIDATIONS_REPOSITORY } from "../interfaces/sale-validations-repository.interface";
import { SalesService } from "./sales.service";
import { StockService } from "../../stock/services/stock.service";

describe("Cierre administrativo de ventas", () => {
  const sales = {
    findById: jest.fn(),
    update: jest.fn(),
  };
  const validations = { findBySale: jest.fn() };
  const installments = { findOne: jest.fn() };
  const history = { create: jest.fn() };
  const user = {
    sub: "admin",
    email: "admin@example.test",
    role: StaffRole.ADMIN,
    societyId: "society",
  };
  let service: SalesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    sales.findById.mockResolvedValue({
      saleId: "sale",
      status: SaleStatus.DELIVERED,
      deliveryDate: "2026-12-01",
      firstInstallmentOnDelivery: false,
    });
    validations.findBySale.mockResolvedValue([
      {
        step: ValidationStep.DELIVERY,
        status: ValidationStatus.APPROVED,
        contractReceived: true,
        dniCopyReceived: false,
        utilityBillReceived: false,
      },
    ]);
    installments.findOne.mockResolvedValue({
      installmentId: "installment",
      status: InstallmentStatus.PARTIAL,
      paidAmount: 10,
      remainingAmount: 90,
    });

    const module = await Test.createTestingModule({
      controllers: [SalesController],
      providers: [
        SalesService,
        { provide: SALES_REPOSITORY, useValue: sales },
        { provide: SALE_VALIDATIONS_REPOSITORY, useValue: validations },
        { provide: DELIVERY_ATTEMPTS_REPOSITORY, useValue: {} },
        { provide: SALE_HISTORY_REPOSITORY, useValue: history },
        { provide: getRepositoryToken(SaleProduct), useValue: {} },
        { provide: getRepositoryToken(Installment), useValue: installments },
        { provide: getRepositoryToken(Society), useValue: {} },
        { provide: FinancingService, useValue: {} },
        { provide: StockService, useValue: {} },
      ],
    }).compile();

    service = module.get(SalesService);
  });

  it("impide cerrar la venta si no se registró el contrato firmado", async () => {
    validations.findBySale.mockResolvedValue([
      {
        step: ValidationStep.DELIVERY,
        status: ValidationStatus.APPROVED,
        contractReceived: false,
      },
    ]);

    await expect(service.close("sale", {}, user)).rejects.toThrow(
      "contrato firmado",
    );
    expect(sales.update).not.toHaveBeenCalled();
  });

  it("exige que exista al menos un pago cuando la cuota 1 no se cobra en la entrega", async () => {
    installments.findOne.mockResolvedValue({
      installmentId: "installment",
      status: InstallmentStatus.PENDING,
      paidAmount: 0,
      remainingAmount: 100,
    });

    await expect(service.close("sale", {}, user)).rejects.toThrow(
      "primer pago",
    );
    expect(sales.update).not.toHaveBeenCalled();
  });

  it("permite cerrar con contrato y primer pago sin exigir DNI ni servicio", async () => {
    await service.close("sale", {}, user);

    expect(sales.update).toHaveBeenCalledWith("sale", {
      status: SaleStatus.CLOSED,
      deliveryDate: "2026-12-01",
    });
    expect(history.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "SALE_CLOSED",
      }),
    );
  });

  it("reserva el cierre exclusivamente a ADMIN y SUPER_ADMIN", () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, SalesController.prototype.close),
    ).toEqual([StaffRole.ADMIN, StaffRole.SUPER_ADMIN]);
  });
});
