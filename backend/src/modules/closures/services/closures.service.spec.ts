import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { NotificationsService } from "../../notifications/services/notifications.service";
import { FinancialAccountsService } from "../../financial-accounts/services/financial-accounts.service";
import { RouteSheet } from "../../route-sheets/entities/route-sheet.entity";
import { CLOSURES_REPOSITORY } from "../interfaces/closures-repository.interface";
import { StaffService } from "../../staff/services/staff.service";
import { ClosuresService } from "./closures.service";

jest.mock("../../staff/services/staff.service", () => ({
  StaffService: class StaffService {},
}));

describe("ClosuresService reconciliation", () => {
  const closure = {
    closureId: "closure",
    staffId: "collector",
    societyId: "society",
    closingDate: new Date("2026-12-30T00:00:00.000Z"),
    totalCollected: "121.00",
  };
  const closuresRepo = {
    findById: jest.fn().mockResolvedValue(closure),
  };
  const routeSheetRepo = {
    find: jest.fn().mockResolvedValue([{ routeSheetId: "route-sheet" }]),
  };
  const dataSource = {
    query: jest.fn().mockResolvedValue([{ total_received: "121.00" }]),
  };
  let service: ClosuresService;

  beforeEach(async () => {
    jest.clearAllMocks();
    closuresRepo.findById.mockResolvedValue(closure);
    routeSheetRepo.find.mockResolvedValue([{ routeSheetId: "route-sheet" }]);
    dataSource.query.mockResolvedValue([{ total_received: "121.00" }]);

    const module = await Test.createTestingModule({
      providers: [
        ClosuresService,
        { provide: CLOSURES_REPOSITORY, useValue: closuresRepo },
        { provide: getRepositoryToken(RouteSheet), useValue: routeSheetRepo },
        { provide: StaffService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
        { provide: DataSource, useValue: dataSource },
        { provide: FinancialAccountsService, useValue: {} },
      ],
    }).compile();

    service = module.get(ClosuresService);
  });

  it("reconciles the actual received total including transfer surcharge", async () => {
    await expect(service.getReconciliation("closure")).resolves.toEqual({
      declared: 121,
      systemCalculated: 121,
      difference: 0,
    });

    expect(routeSheetRepo.find).toHaveBeenCalledWith({
      where: {
        staffId: "collector",
        societyId: "society",
        routeDate: closure.closingDate,
      },
    });
    expect(dataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("SUM(payment.total_received)"),
      [["route-sheet"]],
    );
  });

  it("reports zero without querying payments when the collector had no route", async () => {
    routeSheetRepo.find.mockResolvedValue([]);

    await expect(service.getReconciliation("closure")).resolves.toEqual({
      declared: 121,
      systemCalculated: 0,
      difference: 121,
    });

    expect(dataSource.query).not.toHaveBeenCalled();
  });
});
