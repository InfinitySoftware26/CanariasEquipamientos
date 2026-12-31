import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { QueryRunner } from "typeorm";
import { StaffSociety, StaffSocietyStatus } from "../entities/staff-society.entity";
import { Staff } from "../../staff/entities/staff.entity";
import { StaffSocietiesRepository } from "./staff-societies.repository";

describe("StaffSocietiesRepository", () => {
  const staffRepo = { findOne: jest.fn() };
  const transactionRepo = {
    findOne: jest.fn(),
    create: jest.fn((data) => data),
    save: jest.fn(),
    update: jest.fn(),
  };
  const manager = {
    getRepository: jest.fn((entity) => entity === Staff ? staffRepo : transactionRepo),
  };
  const defaultRepo = {
    manager: { transaction: jest.fn(async (operation) => operation(manager)) },
  };
  let repository: StaffSocietiesRepository;

  beforeEach(async () => {
    jest.clearAllMocks();
    staffRepo.findOne.mockResolvedValue({ staffId: "staff" });
    const module = await Test.createTestingModule({
      providers: [
        StaffSocietiesRepository,
        { provide: getRepositoryToken(StaffSociety), useValue: defaultRepo },
      ],
    }).compile();
    repository = module.get(StaffSocietiesRepository);
  });

  it("reutiliza una vinculación existente en lugar de insertar otra", async () => {
    transactionRepo.findOne.mockResolvedValue({ staffSocietyId: "link" });
    await repository.upsert("staff", "society", StaffSocietyStatus.ACTIVE);
    expect(defaultRepo.manager.transaction).toHaveBeenCalledTimes(1);
    expect(staffRepo.findOne).toHaveBeenCalledWith({
      where: { staffId: "staff" }, lock: { mode: "pessimistic_write" },
    });
    expect(transactionRepo.findOne).toHaveBeenCalledWith({ where: { staffId: "staff", societyId: "society" } });
    expect(transactionRepo.update).toHaveBeenCalledWith({ staffSocietyId: "link" }, { status: StaffSocietyStatus.ACTIVE });
    expect(transactionRepo.save).not.toHaveBeenCalled();
  });

  it("utiliza el repositorio de la transacción para crear la vinculación", async () => {
    transactionRepo.findOne.mockResolvedValue(null);
    const qr: QueryRunner = Object.create(null);
    Object.defineProperty(qr, "manager", { value: manager });
    await repository.upsert("staff", "society", StaffSocietyStatus.ACTIVE, qr);
    expect(qr.manager.getRepository).toHaveBeenCalledWith(StaffSociety);
    expect(qr.manager.getRepository).toHaveBeenCalledWith(Staff);
    expect(transactionRepo.save).toHaveBeenCalledWith({
      staffId: "staff", societyId: "society", status: StaffSocietyStatus.ACTIVE,
    });
    expect(defaultRepo.manager.transaction).not.toHaveBeenCalled();
  });

  it("rechaza la vinculación si no existe el empleado", async () => {
    staffRepo.findOne.mockResolvedValue(null);
    await expect(repository.upsert("staff", "society", StaffSocietyStatus.ACTIVE)).rejects.toThrow("Empleado no encontrado");
    expect(transactionRepo.save).not.toHaveBeenCalled();
  });

  it("espera el bloqueo del empleado antes de buscar una vinculación", async () => {
    let releaseLock: (staff: { staffId: string }) => void = () => undefined;
    staffRepo.findOne.mockReturnValue(new Promise((resolve) => { releaseLock = resolve; }));
    transactionRepo.findOne.mockResolvedValue(null);
    const pending = repository.upsert("staff", "society", StaffSocietyStatus.ACTIVE);
    expect(transactionRepo.findOne).not.toHaveBeenCalled();
    releaseLock({ staffId: "staff" });
    await pending;
    expect(transactionRepo.save).toHaveBeenCalledTimes(1);
  });
});
