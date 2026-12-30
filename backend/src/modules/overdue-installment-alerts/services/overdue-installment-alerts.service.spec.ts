import { Test } from "@nestjs/testing";
import { DataSource } from "typeorm";
jest.mock("@nestjs/schedule", () => ({
  Cron: () => () => undefined,
}));
jest.mock("../../staff/services/staff.service", () => ({
  StaffService: class StaffService {},
}));
import { Notification } from "../../notifications/entities/notification.entity";
import { NotificationDelivery } from "../../notification-deliveries/entities/notification-delivery.entity";
import { StaffService } from "../../staff/services/staff.service";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { OverdueInstallmentAlertsService } from "./overdue-installment-alerts.service";

describe("OverdueInstallmentAlertsService", () => {
  const candidate = {
    societyId: "society",
    saleId: "sale",
    clientId: "client",
    clientName: "Cliente Ejemplo",
    firstInstallmentId: "first",
    secondInstallmentId: "second",
  };
  const notificationRepository = {
    create: jest.fn((notification) => notification),
    save: jest.fn(),
  };
  const deliveryRepository = { insert: jest.fn() };
  const repositories = new Map<Function, object>([
    [Notification, notificationRepository],
    [NotificationDelivery, deliveryRepository],
  ]);
  const manager = {
    getRepository: jest.fn((entity: Function) => repositories.get(entity)),
    query: jest.fn(),
  };
  const dataSource = {
    query: jest.fn(),
    transaction: jest.fn((operation: (manager: object) => Promise<unknown>) =>
      operation(manager),
    ),
  };
  const staffService = { findAll: jest.fn() };
  let service: OverdueInstallmentAlertsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    dataSource.query.mockResolvedValue([candidate]);
    manager.query.mockResolvedValue([{ alert_id: "alert" }]);
    notificationRepository.save.mockResolvedValue({
      notificationId: "notification",
    });
    deliveryRepository.insert.mockResolvedValue(undefined);
    staffService.findAll.mockResolvedValue([
      { staffId: "admin", role: StaffRole.ADMIN },
      { staffId: "manager", role: StaffRole.MANAGER },
      { staffId: "seller", role: StaffRole.SELLER },
    ]);
    const module = await Test.createTestingModule({
      providers: [
        OverdueInstallmentAlertsService,
        { provide: DataSource, useValue: dataSource },
        { provide: StaffService, useValue: staffService },
      ],
    }).compile();
    service = module.get(OverdueInstallmentAlertsService);
  });

  it("creates one internal notification for administrative recipients only", async () => {
    await service.scanDaily();

    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        relatedEntityType: "overdue_installment_alert",
        relatedEntityId: "alert",
      }),
    );
    expect(deliveryRepository.insert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ staffId: "admin" }),
        expect.objectContaining({ staffId: "manager" }),
      ]),
    );
    expect(deliveryRepository.insert.mock.calls[0][0]).toHaveLength(2);
  });

  it("does not duplicate a previously created alert or notification", async () => {
    manager.query.mockResolvedValue([]);

    await service.scanDaily();

    expect(notificationRepository.save).not.toHaveBeenCalled();
    expect(deliveryRepository.insert).not.toHaveBeenCalled();
  });
});
