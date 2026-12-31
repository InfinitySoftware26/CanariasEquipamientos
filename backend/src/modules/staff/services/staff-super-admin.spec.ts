import "reflect-metadata";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { Test } from "@nestjs/testing";
import { DataSource, QueryFailedError } from "typeorm";
import request = require("supertest");
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../../common/guards/roles.guard";
import { SocietyGuard } from "../../../common/guards/society.guard";
import { JwtPayload } from "../../../common/interfaces/jwt-payload.interface";
import { AuthController } from "../../auth/controllers/auth.controller";
import { AuthService } from "../../auth/services/auth.service";
import { JwtStrategy } from "../../auth/strategies/jwt.strategy";
import { LocalStrategy } from "../../auth/strategies/local.strategy";
import { Society } from "../../societies/entities/society.entity";
import { StaffSocietyStatus } from "../../societies/entities/staff-society.entity";
import {
  ISocietiesRepository,
  SOCIETIES_REPOSITORY,
} from "../../societies/interfaces/societies-repository.interface";
import {
  IStaffSocietiesRepository,
  STAFF_SOCIETIES_REPOSITORY,
} from "../../societies/interfaces/staff-societies-repository.interface";
import { SocietiesService } from "../../societies/services/societies.service";
import { StaffController } from "../controllers/staff.controller";
import { Staff } from "../entities/staff.entity";
import { IStaffRepository, STAFF_REPOSITORY } from "../interfaces/staff-repository.interface";
import { StaffService } from "./staff.service";

describe("Alta de SUPER_ADMIN y autenticación multi-sociedad (HTTP con repositorios simulados)", () => {
  const creatorId = "10000000-0000-4000-8000-000000000001";
  const newStaffId = "20000000-0000-4000-8000-000000000001";
  const societies = [1, 2, 3, 4].map((number) =>
    Object.assign(new Society(), {
      societyId: `30000000-0000-4000-8000-00000000000${number}`,
      name: `Sociedad ${number}`,
    }),
  );
  const activeSociety = societies[0].societyId;
  const dto = {
    name: "Nueva administradora",
    dni: "12345678",
    email: "nuevo@example.test",
    password: "Password123",
    phone: "123456",
    societyId: activeSociety,
  };
  type Link = { staffId: string; societyId: string; status: StaffSocietyStatus };
  let staff: Staff[];
  let links: Link[];
  let failSocietyId: string | null;
  let app: INestApplication;
  let jwt: JwtService;
  const queryRunner = { manager: {} };

  const staffRepo: jest.Mocked<IStaffRepository> = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByEmail: jest.fn(),
    findByDni: jest.fn(),
    findByEmailWithPassword: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updatePassword: jest.fn(),
  };
  const societiesRepo: jest.Mocked<ISocietiesRepository> = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByTaxId: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };
  const linksRepo: jest.Mocked<IStaffSocietiesRepository> = {
    findBySocietyWithStaff: jest.fn(),
    findByStaff: jest.fn(),
    upsert: jest.fn(),
  };
  const dataSource = {
    transaction: jest.fn(async (operation: (manager: { queryRunner: typeof queryRunner }) => Promise<Staff>) => {
      const previousStaff = [...staff];
      const previousLinks = [...links];
      try {
        return await operation({ queryRunner });
      } catch (error) {
        staff = previousStaff;
        links = previousLinks;
        throw error;
      }
    }),
  };

  beforeAll(async () => {
    const config = new ConfigService({
      JWT_SECRET: "staff-test-secret",
      JWT_REFRESH_SECRET: "staff-test-refresh-secret",
      JWT_EXPIRATION: "15m",
      JWT_REFRESH_EXPIRATION: "7d",
    });
    const module = await Test.createTestingModule({
      imports: [PassportModule, JwtModule.register({ secret: "staff-test-secret" })],
      controllers: [StaffController, AuthController],
      providers: [
        StaffService,
        SocietiesService,
        AuthService,
        JwtStrategy,
        LocalStrategy,
        JwtAuthGuard,
        RolesGuard,
        SocietyGuard,
        { provide: ConfigService, useValue: config },
        { provide: DataSource, useValue: dataSource },
        { provide: STAFF_REPOSITORY, useValue: staffRepo },
        { provide: SOCIETIES_REPOSITORY, useValue: societiesRepo },
        { provide: STAFF_SOCIETIES_REPOSITORY, useValue: linksRepo },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    jwt = module.get(JwtService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    staff = [];
    links = societies.map((society) => ({
      staffId: creatorId,
      societyId: society.societyId,
      status: StaffSocietyStatus.ACTIVE,
    }));
    failSocietyId = null;
    staffRepo.findAll.mockResolvedValue([]);
    staffRepo.findById.mockImplementation(async (id) => staff.find((item) => item.staffId === id) ?? null);
    staffRepo.findByEmail.mockImplementation(async (email) => staff.find((item) => item.email === email) ?? null);
    staffRepo.findByDni.mockImplementation(async (dni) => staff.find((item) => item.dni === dni) ?? null);
    staffRepo.findByEmailWithPassword.mockImplementation(async (email) =>
      staff.find((item) => item.email === email && item.isActive) ?? null,
    );
    staffRepo.create.mockImplementation(async (data) => {
      const created = Object.assign(new Staff(), data, { staffId: newStaffId });
      staff.push(created);
      return created;
    });
    staffRepo.update.mockImplementation(async (id, data) => {
      const target = staff.find((item) => item.staffId === id);
      if (!target) throw new Error("Empleado de prueba no encontrado");
      return Object.assign(target, data);
    });
    societiesRepo.findAll.mockResolvedValue(societies);
    linksRepo.findByStaff.mockImplementation(async (staffId) =>
      links.filter((link) => link.staffId === staffId && link.status === StaffSocietyStatus.ACTIVE)
        .map((link) => ({
          societyId: link.societyId,
          societyName: societies.find((society) => society.societyId === link.societyId)?.name ?? "",
          status: link.status,
        })),
    );
    linksRepo.upsert.mockImplementation(async (staffId, societyId, status) => {
      if (societyId === failSocietyId) throw new Error("Error de vinculación simulado");
      const existing = links.find((link) => link.staffId === staffId && link.societyId === societyId);
      if (existing) existing.status = status;
      else links.push({ staffId, societyId, status });
    });
  });

  afterAll(async () => {
    await app.close();
  });

  function token(role: StaffRole, societyId = activeSociety): string {
    return jwt.sign({ sub: creatorId, email: "creador@example.test", role, societyId });
  }

  it("crea, vincula una vez a cada sociedad, autentica y permite cambiar de sociedad", async () => {
    const created = await request(app.getHttpServer())
      .post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto)
      .expect(201);
    expect(created.body.staffId).toBe(newStaffId);
    expect(staff[0].primarySocietyId).toBe(activeSociety);
    expect(staff[0].passwordHash).not.toBe(dto.password);
    expect(staffRepo.create.mock.calls[0][1]).toBe(queryRunner);
    expect(linksRepo.upsert).toHaveBeenCalledTimes(4);
    for (const society of societies) {
      expect(links.filter((link) => link.staffId === newStaffId && link.societyId === society.societyId))
        .toHaveLength(1);
      expect(linksRepo.upsert).toHaveBeenCalledWith(
        newStaffId, society.societyId, StaffSocietyStatus.ACTIVE, queryRunner,
      );
    }

    const login = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: dto.email, password: dto.password })
      .expect(200);
    await request(app.getHttpServer()).post("/auth/login")
      .send({ email: dto.email, password: "Incorrecta123" }).expect(401);
    expect(login.body.user.societies.map((society: { societyId: string }) => society.societyId))
      .toEqual(societies.map((society) => society.societyId));
    expect(jwt.verify<JwtPayload>(login.body.accessToken).societyId).toBe(activeSociety);

    let accessToken: string = login.body.accessToken;
    for (const society of [societies[1], societies[2], societies[3], societies[0]]) {
      const selected = await request(app.getHttpServer())
        .post("/auth/select-society")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ societyId: society.societyId })
        .expect(200);
      accessToken = selected.body.accessToken;
      expect(jwt.verify<JwtPayload>(accessToken).societyId).toBe(society.societyId);
      await request(app.getHttpServer()).get("/staff")
        .set("Authorization", `Bearer ${accessToken}`).expect(200);
      expect(staffRepo.findAll).toHaveBeenLastCalledWith(society.societyId);
    }
    await request(app.getHttpServer())
      .post("/auth/select-society")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ societyId: "40000000-0000-4000-8000-000000000001" })
      .expect(403);
  });

  it("usa la sociedad autenticada cuando se omite societyId", async () => {
    const withoutSociety = { ...dto, societyId: undefined };
    await request(app.getHttpServer())
      .post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(withoutSociety)
      .expect(201);
    expect(staff[0].primarySocietyId).toBe(activeSociety);
    expect(links.filter((link) => link.staffId === newStaffId)).toHaveLength(4);
  });

  it("rechaza contexto inexistente, distinto o no vinculado antes de crear", async () => {
    const withoutSociety = { ...dto, societyId: undefined };
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN, "")}`)
      .send(withoutSociety).expect(400);
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send({ ...dto, societyId: societies[1].societyId }).expect(403);
    links = [];
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(403);
    societiesRepo.findAll.mockResolvedValueOnce([]);
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(400);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it("informa errores al consultar la vinculación sin crear el empleado", async () => {
    linksRepo.findByStaff.mockRejectedValueOnce(new Error("Error de consulta simulado"));
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(500);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it.each([StaffRole.MANAGER, StaffRole.ADMIN, StaffRole.SELLER, StaffRole.COLLECTOR])(
    "impide a %s invocar directamente el endpoint de SUPER_ADMIN",
    async (role) => {
      await request(app.getHttpServer()).post("/staff/super-admin")
        .set("Authorization", `Bearer ${token(role)}`).send(dto).expect(403);
      expect(staffRepo.create).not.toHaveBeenCalled();
    },
  );

  it("rechaza el alta sin autenticación", async () => {
    await request(app.getHttpServer()).post("/staff/super-admin").send(dto).expect(401);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it.each([
    [StaffRole.SUPER_ADMIN, StaffRole.MANAGER],
    [StaffRole.MANAGER, StaffRole.ADMIN],
    [StaffRole.MANAGER, StaffRole.SELLER],
    [StaffRole.MANAGER, StaffRole.COLLECTOR],
    [StaffRole.ADMIN, StaffRole.SELLER],
    [StaffRole.ADMIN, StaffRole.COLLECTOR],
  ])("conserva que %s pueda crear %s", async (creator, target) => {
    await request(app.getHttpServer()).post("/staff")
      .set("Authorization", `Bearer ${token(creator)}`)
      .send({ ...dto, role: target }).expect(201);
    expect(staff[0].role).toBe(target);
    expect(links.filter((link) => link.staffId === newStaffId)).toHaveLength(1);
  });

  it.each([
    [StaffRole.MANAGER, StaffRole.MANAGER],
    [StaffRole.ADMIN, StaffRole.ADMIN],
    [StaffRole.ADMIN, StaffRole.MANAGER],
  ])("conserva las restricciones de creación de %s hacia %s", async (creator, target) => {
    await request(app.getHttpServer()).post("/staff")
      .set("Authorization", `Bearer ${token(creator)}`)
      .send({ ...dto, role: target }).expect(403);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it("rechaza SUPER_ADMIN en el endpoint general", async () => {
    await request(app.getHttpServer()).post("/staff")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send({ ...dto, role: StaffRole.SUPER_ADMIN }).expect(400);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it.each([StaffRole.MANAGER, StaffRole.ADMIN])(
    "impide que %s asigne SUPER_ADMIN al editar",
    async (role) => {
      staff.push(Object.assign(new Staff(), { staffId: newStaffId, role: StaffRole.SELLER }));
      await request(app.getHttpServer()).patch(`/staff/${newStaffId}`)
        .set("Authorization", `Bearer ${token(role)}`)
        .send({ role: StaffRole.SUPER_ADMIN }).expect(403);
      expect(staffRepo.update).not.toHaveBeenCalled();
    },
  );

  it("permite a SUPER_ADMIN asignar su rol al editar", async () => {
    staff.push(Object.assign(new Staff(), { staffId: newStaffId, role: StaffRole.SELLER }));
    await request(app.getHttpServer()).patch(`/staff/${newStaffId}`)
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send({ role: StaffRole.SUPER_ADMIN }).expect(200);
    expect(staff[0].role).toBe(StaffRole.SUPER_ADMIN);
  });

  it("conserva la edición existente cuando MANAGER no modifica el rol SUPER_ADMIN", async () => {
    staff.push(Object.assign(new Staff(), { staffId: newStaffId, role: StaffRole.SUPER_ADMIN }));
    await request(app.getHttpServer()).patch(`/staff/${newStaffId}`)
      .set("Authorization", `Bearer ${token(StaffRole.MANAGER)}`)
      .send({ name: "Nombre", role: StaffRole.SUPER_ADMIN }).expect(200);
    expect(staff[0].name).toBe("Nombre");
  });

  it.each(["email", "dni"])("rechaza %s duplicado", async (field) => {
    staff.push(Object.assign(new Staff(), {
      email: field === "email" ? dto.email : "otro@example.test",
      dni: field === "dni" ? dto.dni : "87654321",
    }));
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(409);
    expect(staffRepo.create).not.toHaveBeenCalled();
  });

  it("revierte el alta y las vinculaciones si falla una asociación", async () => {
    failSocietyId = societies[2].societyId;
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(500);
    expect(staff).toHaveLength(0);
    expect(links.filter((link) => link.staffId === newStaffId)).toHaveLength(0);
  });

  it("traduce conflictos de unicidad concurrentes de la base de datos", async () => {
    staffRepo.create.mockRejectedValueOnce(
      new QueryFailedError("INSERT", [], Object.assign(new Error("duplicate"), { code: "23505" })),
    );
    await request(app.getHttpServer()).post("/staff/super-admin")
      .set("Authorization", `Bearer ${token(StaffRole.SUPER_ADMIN)}`)
      .send(dto).expect(409);
    expect(staff).toHaveLength(0);
  });
});
