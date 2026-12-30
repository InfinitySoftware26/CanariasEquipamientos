import { Test } from "@nestjs/testing";
import { PaymentMethod } from "../../../common/enums/payment-method.enum";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { Installment } from "../../installments/entities/installment.entity";
import { InstallmentsService } from "../../installments/services/installments.service";
import {
  PAYMENT_INSTALLMENT_APPLICATIONS_REPOSITORY,
} from "../interfaces/payment-installment-applications-repository.interface";
import { PAYMENTS_REPOSITORY } from "../interfaces/payments-repository.interface";
import { Payment } from "../entities/payment.entity";
import { PaymentsService } from "./payments.service";

describe("PaymentsService transfer surcharge", () => {
  const paymentsRepo = {
    create: jest.fn(),
    findById: jest.fn(),
    findBySale: jest.fn(),
    findBySociety: jest.fn(),
    findByStaffAndDateRange: jest.fn(),
  };
  const applicationsRepo = {
    create: jest.fn(),
    findByPayment: jest.fn(),
    findByInstallment: jest.fn(),
    sumByPayment: jest.fn(),
  };
  const installmentsService = {
    findById: jest.fn(),
    getTotalToCollect: jest.fn(),
    payInstallment: jest.fn(),
  };
  let service: PaymentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    paymentsRepo.create.mockImplementation(async (data) =>
      Object.assign(new Payment(), { paymentId: "payment", ...data }),
    );
    applicationsRepo.create.mockResolvedValue({});
    installmentsService.findById.mockResolvedValue(
      Object.assign(new Installment(), {
        installmentId: "installment",
        clientId: "client",
        saleId: "sale",
      }),
    );
    installmentsService.getTotalToCollect.mockResolvedValue({
      remainingAmount: 100,
      lateInterestAmount: 0,
      totalToCollect: 100,
    });

    const module = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: PAYMENTS_REPOSITORY, useValue: paymentsRepo },
        {
          provide: PAYMENT_INSTALLMENT_APPLICATIONS_REPOSITORY,
          useValue: applicationsRepo,
        },
        { provide: InstallmentsService, useValue: installmentsService },
      ],
    }).compile();

    service = module.get(PaymentsService);
  });

  const user = {
    sub: "staff",
    email: "staff@example.test",
    role: StaffRole.ADMIN,
    societyId: "society",
  };

  it("applies the default transfer surcharge without imputing it to the installment", async () => {
    await service.registerPayment(
      {
        saleId: "sale",
        clientId: "client",
        amount: 100,
        method: PaymentMethod.TRANSFER,
        installmentId: "installment",
      },
      user,
    );

    expect(paymentsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 100,
        transferSurcharge: 21,
        totalReceived: 121,
        transferSurchargeApplied: true,
      }),
    );
    expect(installmentsService.payInstallment).toHaveBeenCalledWith(
      "installment",
      100,
    );
    expect(applicationsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ appliedAmount: 100 }),
    );
  });

  it("allows disabling the surcharge for a transfer", async () => {
    await service.registerPayment(
      {
        saleId: "sale",
        clientId: "client",
        amount: 12.34,
        method: PaymentMethod.TRANSFER,
        applyTransferSurcharge: false,
      },
      user,
    );

    expect(paymentsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 12.34,
        transferSurcharge: 0,
        totalReceived: 12.34,
        transferSurchargeApplied: false,
      }),
    );
  });

  it("rounds the surcharge on the partial base amount", async () => {
    await service.registerPayment(
      {
        saleId: "sale",
        clientId: "client",
        amount: 12.34,
        method: PaymentMethod.TRANSFER,
      },
      user,
    );

    expect(paymentsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 12.34,
        transferSurcharge: 2.59,
        totalReceived: 14.93,
        transferSurchargeApplied: true,
      }),
    );
  });

  it("never applies a transfer surcharge to other payment methods", async () => {
    await service.registerPayment(
      {
        saleId: "sale",
        clientId: "client",
        amount: 12.34,
        method: PaymentMethod.CASH,
        applyTransferSurcharge: true,
      },
      user,
    );

    expect(paymentsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 12.34,
        transferSurcharge: 0,
        totalReceived: 12.34,
        transferSurchargeApplied: false,
      }),
    );
  });

  it("applies the default surcharge to route-sheet collections while applying only the base amount", async () => {
    await service.registerFromCollection({
      societyId: "society",
      staffId: "staff",
      installmentId: "installment",
      routeSheetItemId: "route-item",
      amount: 50,
      method: PaymentMethod.TRANSFER,
    });

    expect(paymentsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 50,
        transferSurcharge: 10.5,
        totalReceived: 60.5,
        transferSurchargeApplied: true,
      }),
    );
    expect(installmentsService.payInstallment).toHaveBeenCalledWith(
      "installment",
      50,
    );
  });
});
