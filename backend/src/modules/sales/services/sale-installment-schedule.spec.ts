import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { In } from "typeorm";
import { PaymentFrequency } from "../../../common/enums/payment-frequency.enum";
import { InstallmentStatus } from "../../../common/enums/installment-status.enum";
import { Installment } from "../../installments/entities/installment.entity";
import { SALES_REPOSITORY } from "../interfaces/sales-repository.interface";
import { Sale } from "../entities/sale.entity";
import { SaleInstallmentScheduleService } from "./sale-installment-schedule.service";

describe("SaleInstallmentScheduleService", () => {
  const salesRepository = { update: jest.fn() };
  const installmentsRepository = {
    find: jest.fn(),
    create: jest.fn((data: Partial<Installment>) =>
      Object.assign(new Installment(), data),
    ),
    save: jest.fn(),
    delete: jest.fn(),
  };
  let service: SaleInstallmentScheduleService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        SaleInstallmentScheduleService,
        { provide: SALES_REPOSITORY, useValue: salesRepository },
        {
          provide: getRepositoryToken(Installment),
          useValue: installmentsRepository,
        },
      ],
    }).compile();

    service = module.get(SaleInstallmentScheduleService);
  });

  function makeSale(installmentsCount: number) {
    return Object.assign(new Sale(), {
      saleId: "sale",
      clientId: "client",
      societyId: "society",
      installmentsCount,
      installmentAmount: 100,
      paymentFrequency: PaymentFrequency.MONTHLY,
      firstInstallmentOnDelivery: true,
      dailyLateInterestRate: 0,
      secondDueDate: "2026-11-10",
      collectionScheduleType: null,
      manualCollectionDate: null,
      collectionWeekday: null,
      firstDueDate: null,
    });
  }

  function makeInstallment(installmentNumber: number) {
    return Object.assign(new Installment(), {
      installmentId: `installment-${installmentNumber}`,
      saleId: "sale",
      installmentNumber,
      paidAmount: 0,
      status: InstallmentStatus.PENDING,
    });
  }

  it("preserves installment IDs when regenerating a schedule", async () => {
    const existing = [makeInstallment(1), makeInstallment(2)];
    installmentsRepository.find.mockResolvedValue(existing);

    await service.generateInstallments(makeSale(2), "2026-10-10");

    expect(installmentsRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          installmentId: "installment-1",
          installmentNumber: 1,
          amount: 100,
        }),
        expect.objectContaining({
          installmentId: "installment-2",
          installmentNumber: 2,
          amount: 100,
        }),
      ]),
    );
    expect(installmentsRepository.delete).not.toHaveBeenCalled();
  });

  it("deletes only excess installments when the plan shrinks", async () => {
    const existing = [
      makeInstallment(1),
      makeInstallment(2),
      makeInstallment(3),
    ];
    installmentsRepository.find.mockResolvedValue(existing);

    await service.generateInstallments(makeSale(2), "2026-10-10");

    expect(installmentsRepository.delete).toHaveBeenCalledWith({
      installmentId: In(["installment-3"]),
    });
    expect(installmentsRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ installmentId: "installment-1" }),
        expect.objectContaining({ installmentId: "installment-2" }),
      ]),
    );
  });
});
