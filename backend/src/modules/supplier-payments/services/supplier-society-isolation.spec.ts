import 'reflect-metadata';
import { ExecutionContext, ForbiddenException, INestApplication, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import request = require('supertest');
import type { Response } from 'express';
import { StaffRole } from '../../../common/enums/staff-role.enum';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../../../common/interfaces/jwt-payload.interface';
import { Supplier } from '../../suppliers/entities/supplier.entity';
import { SuppliersController } from '../../suppliers/controllers/suppliers.controller';
import { SUPPLIERS_REPOSITORY } from '../../suppliers/interfaces/suppliers-repository.interface';
import { SuppliersRepository } from '../../suppliers/repositories/suppliers.repository';
import { SuppliersService } from '../../suppliers/services/suppliers.service';
import { SupplierInvoicesService } from '../../supplier-invoices/services/supplier-invoices.service';
import { FinancialAccountsService } from '../../financial-accounts/services/financial-accounts.service';
import { Receipt } from '../../receipts/entities/receipt.entity';
import { RECEIPTS_REPOSITORY } from '../../receipts/interfaces/receipts-repository.interface';
import { ReceiptsRepository } from '../../receipts/repositories/receipts.repository';
import { ReceiptsService } from '../../receipts/services/receipts.service';
import { ReceiptsController } from '../../receipts/controllers/receipts.controller';
import { ReportsController } from '../../reports/controllers/reports.controller';
import { ReportsService } from '../../reports/services/reports.service';
import { RouteSheetsService } from '../../route-sheets/services/route-sheets.service';
import { PaymentsService } from '../../payments/services/payments.service';
import { InstallmentsService } from '../../installments/services/installments.service';
import { FailedVisitsService } from '../../failed-visits/services/failed-visits.service';
import { CashboxService } from '../../cashbox/services/cashbox.service';
import { CashMovementsService } from '../../cash-movements/services/cash-movements.service';
import { SupplierPayment } from '../entities/supplier-payment.entity';
import { SUPPLIER_PAYMENTS_REPOSITORY } from '../interfaces/supplier-payments-repository.interface';
import { SupplierPaymentsRepository } from '../repositories/supplier-payments.repository';
import { SupplierPaymentsController } from '../controllers/supplier-payments.controller';
import { SupplierPaymentsService } from './supplier-payments.service';

jest.mock('../../receipts/utils/receipt-pdf.util', () => ({
  buildReceiptPdf: jest.fn().mockResolvedValue(Buffer.from('pdf')),
}));

describe('Aislamiento por sociedad de proveedores, pagos y recibos', () => {
  const supplierRepo = {
    findById: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const paymentRepo = {
    findById: jest.fn(),
    findBySupplier: jest.fn(),
    sumBySupplier: jest.fn(),
  };
  const invoiceService = {
    findApplicationsByPayment: jest.fn(),
    sumAppliedByPayment: jest.fn(),
    applyPayment: jest.fn(),
  };
  const invoiceRepo = { findOne: jest.fn() };
  const receiptRepo = { findById: jest.fn() };
  const dataSource = { getRepository: jest.fn(() => invoiceRepo) };
  const user = { sub: 'staff', email: 'user@example.test', role: StaffRole.SUPER_ADMIN, societyId: 'society-a' };
  let suppliers: SuppliersService;
  let payments: SupplierPaymentsService;
  let receipts: ReceiptsService;
  let suppliersController: SuppliersController;
  let paymentsController: SupplierPaymentsController;
  let receiptsController: ReceiptsController;
  let reportsController: ReportsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [SuppliersController, SupplierPaymentsController, ReceiptsController, ReportsController],
      providers: [
        SuppliersService,
        SupplierPaymentsService,
        ReceiptsService,
        ReportsService,
        { provide: SUPPLIERS_REPOSITORY, useValue: supplierRepo },
        { provide: SUPPLIER_PAYMENTS_REPOSITORY, useValue: paymentRepo },
        { provide: RECEIPTS_REPOSITORY, useValue: receiptRepo },
        { provide: SupplierInvoicesService, useValue: invoiceService },
        { provide: FinancialAccountsService, useValue: {} },
        { provide: DataSource, useValue: dataSource },
        { provide: RouteSheetsService, useValue: {} },
        { provide: PaymentsService, useValue: {} },
        { provide: InstallmentsService, useValue: {} },
        { provide: FailedVisitsService, useValue: {} },
        { provide: CashboxService, useValue: {} },
        { provide: CashMovementsService, useValue: {} },
      ],
    }).compile();
    suppliers = module.get(SuppliersService);
    payments = module.get(SupplierPaymentsService);
    receipts = module.get(ReceiptsService);
    suppliersController = module.get(SuppliersController);
    paymentsController = module.get(SupplierPaymentsController);
    receiptsController = module.get(ReceiptsController);
    reportsController = module.get(ReportsController);
  });

  it('limita detalle, edición y desactivación a la sociedad seleccionada', async () => {
    supplierRepo.findById.mockResolvedValueOnce(null).mockResolvedValue({ supplierId: 'supplier' });
    supplierRepo.update.mockResolvedValue(true);
    supplierRepo.setActive.mockResolvedValue(true);
    await expect(suppliersController.findOne('other', user)).rejects.toBeInstanceOf(NotFoundException);
    await suppliersController.update('supplier', { name: 'Nuevo' }, user);
    await suppliersController.deactivate('supplier', user);
    expect(supplierRepo.findById).toHaveBeenCalledWith('other', 'society-a');
    expect(supplierRepo.update).toHaveBeenCalledWith('supplier', 'society-a', { name: 'Nuevo' });
    expect(supplierRepo.setActive).toHaveBeenCalledWith('supplier', 'society-a', false);
    await expect(suppliers.findByIdInSociety('supplier', '')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza edición y desactivación de proveedores ajenos', async () => {
    supplierRepo.findById.mockResolvedValue(null);
    await expect(suppliersController.update('other', { name: 'Nuevo' }, user)).rejects.toBeInstanceOf(NotFoundException);
    await expect(suppliersController.deactivate('other', user)).rejects.toBeInstanceOf(NotFoundException);
    expect(supplierRepo.update).not.toHaveBeenCalled();
    expect(supplierRepo.setActive).not.toHaveBeenCalled();
  });

  it('informa si el proveedor deja de coincidir al ejecutar la escritura', async () => {
    supplierRepo.findById.mockResolvedValue({ supplierId: 'supplier' });
    supplierRepo.update.mockResolvedValue(false);
    supplierRepo.setActive.mockResolvedValue(false);
    await expect(suppliersController.update('supplier', { name: 'Nuevo' }, user)).rejects.toBeInstanceOf(NotFoundException);
    await expect(suppliersController.deactivate('supplier', user)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('aísla el resumen y las aplicaciones de pagos', async () => {
    supplierRepo.findById.mockResolvedValue({ supplierId: 'supplier' });
    paymentRepo.findBySupplier.mockResolvedValue([]);
    paymentRepo.sumBySupplier.mockResolvedValue(0);
    await paymentsController.getSupplierSummary('supplier', user);
    expect(paymentRepo.findBySupplier).toHaveBeenCalledWith('supplier', 'society-a');
    expect(paymentRepo.sumBySupplier).toHaveBeenCalledWith('supplier', 'society-a');

    paymentRepo.findById.mockResolvedValue(null);
    await expect(paymentsController.findApplications('other-payment', user)).rejects.toBeInstanceOf(NotFoundException);
    expect(paymentRepo.findById).toHaveBeenCalledWith('other-payment', 'society-a');
    expect(invoiceService.findApplicationsByPayment).not.toHaveBeenCalled();
    await expect(payments.findById('payment', '')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza el resumen de proveedor ajeno sin consultar pagos', async () => {
    supplierRepo.findById.mockResolvedValue(null);
    await expect(paymentsController.getSupplierSummary('other', user)).rejects.toBeInstanceOf(NotFoundException);
    expect(paymentRepo.findBySupplier).not.toHaveBeenCalled();
    expect(paymentRepo.sumBySupplier).not.toHaveBeenCalled();
  });

  it('verifica todas las facturas antes de aplicar cualquiera', async () => {
    paymentRepo.findById.mockResolvedValue({ supplierId: 'supplier', amount: 100 });
    invoiceRepo.findOne.mockResolvedValueOnce({}).mockResolvedValueOnce(null);
    const dto = { applications: [
      { supplierInvoiceId: 'valid', amount: 10 },
      { supplierInvoiceId: 'foreign', amount: 10 },
    ] };
    await expect(paymentsController.applyPayment('payment', dto, user)).rejects.toBeInstanceOf(NotFoundException);
    expect(invoiceRepo.findOne).toHaveBeenCalledWith({
      where: { supplierInvoiceId: 'foreign', societyId: 'society-a', supplierId: 'supplier' },
    });
    expect(invoiceService.applyPayment).not.toHaveBeenCalled();
  });

  it('conserva la imputación existente cuando todas las facturas pertenecen al pago', async () => {
    paymentRepo.findById.mockResolvedValue({ supplierId: 'supplier', amount: 100 });
    invoiceRepo.findOne.mockResolvedValue({});
    invoiceService.sumAppliedByPayment.mockResolvedValue(0);
    await paymentsController.applyPayment('payment', {
      applications: [{ supplierInvoiceId: 'invoice', amount: 10 }],
    }, user);
    expect(invoiceService.applyPayment).toHaveBeenCalledWith('payment', 'invoice', 10);
  });

  it('rechaza la imputación de un pago ajeno antes de consultar facturas', async () => {
    paymentRepo.findById.mockResolvedValue(null);
    await expect(paymentsController.applyPayment('foreign', {
      applications: [{ supplierInvoiceId: 'invoice', amount: 10 }],
    }, user)).rejects.toBeInstanceOf(NotFoundException);
    expect(dataSource.getRepository).not.toHaveBeenCalled();
    expect(invoiceService.applyPayment).not.toHaveBeenCalled();
  });

  it('protege detalle y ambas descargas sin distinguir recibos de clientes y proveedores', async () => {
    const res = Object.create(null) as Response;
    res.set = jest.fn();
    res.send = jest.fn();
    receiptRepo.findById.mockResolvedValue(null);
    await expect(receiptsController.findOne('foreign', user)).rejects.toBeInstanceOf(NotFoundException);
    await expect(receiptsController.downloadPdf('foreign', res, user)).rejects.toBeInstanceOf(NotFoundException);
    await expect(reportsController.receiptPdf('foreign', user, res)).rejects.toBeInstanceOf(NotFoundException);
    expect(res.send).not.toHaveBeenCalled();
    expect(receiptRepo.findById).toHaveBeenCalledWith('foreign', 'society-a');
    await expect(receipts.findById('receipt', '')).rejects.toBeInstanceOf(ForbiddenException);

    for (const source of [{ paymentId: 'client' }, { supplierPaymentId: 'supplier' }]) {
      receiptRepo.findById.mockResolvedValue({ receiptNumber: 1, ...source });
      await receiptsController.downloadPdf('receipt', res, user);
      await reportsController.receiptPdf('receipt', user, res);
    }
    expect(res.send).toHaveBeenCalledTimes(4);
  });

  it('conserva roles de pagos y acceso al listado de proveedores', () => {
    expect(Reflect.getMetadata(ROLES_KEY, SupplierPaymentsController.prototype.findApplications))
      .toEqual([StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN]);
    expect(Reflect.getMetadata(ROLES_KEY, SuppliersController.prototype.findAll)).toBeUndefined();
  });
});

describe('Condiciones de sociedad en repositorios', () => {
  const qb = {
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ sum: '0' }),
  };
  const repo = {
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: jest.fn(() => qb),
  };

  it('incluye sociedad en lecturas, escrituras y totalizaciones', async () => {
    const module = await Test.createTestingModule({
      providers: [
        SuppliersRepository, SupplierPaymentsRepository, ReceiptsRepository,
        { provide: getRepositoryToken(Supplier), useValue: repo },
        { provide: getRepositoryToken(SupplierPayment), useValue: repo },
        { provide: getRepositoryToken(Receipt), useValue: repo },
      ],
    }).compile();
    const suppliers = module.get(SuppliersRepository);
    const payments = module.get(SupplierPaymentsRepository);
    const receipts = module.get(ReceiptsRepository);
    await suppliers.findById('supplier', 'society-a');
    expect(repo.findOne).toHaveBeenCalledWith({ where: { supplierId: 'supplier', societyId: 'society-a' } });
    await suppliers.update('supplier', 'society-a', { name: 'Nuevo' });
    await suppliers.setActive('supplier', 'society-a', false);
    expect(repo.update).toHaveBeenCalledWith({ supplierId: 'supplier', societyId: 'society-a' }, { name: 'Nuevo' });
    expect(repo.update).toHaveBeenCalledWith({ supplierId: 'supplier', societyId: 'society-a' }, { active: false });
    await payments.findById('payment', 'society-a');
    expect(repo.findOne).toHaveBeenCalledWith({ where: { supplierPaymentId: 'payment', societyId: 'society-a' } });
    await payments.findBySupplier('supplier', 'society-a');
    expect(repo.find).toHaveBeenCalledWith({ where: { supplierId: 'supplier', societyId: 'society-a' }, order: { paymentDate: 'DESC' } });
    await payments.sumBySupplier('supplier', 'society-a');
    expect(qb.andWhere).toHaveBeenCalledWith('sp.society_id = :societyId', { societyId: 'society-a' });
    await receipts.findById('receipt', 'society-a');
    expect(repo.findOne).toHaveBeenCalledWith({ where: { receiptId: 'receipt', societyId: 'society-a' } });
  });

  describe('Permisos HTTP de proveedores y recibos', () => {
    const supplierId = '11111111-1111-4111-8111-111111111111';
    const supplierReceiptId = '22222222-2222-4222-8222-222222222222';
    const clientReceiptId = '33333333-3333-4333-8333-333333333333';
    const user: JwtPayload = {
      sub: 'staff',
      email: 'user@example.test',
      role: StaffRole.ADMIN,
      societyId: 'society-a',
    };
    let app: INestApplication;

    beforeAll(async () => {
      const module = await Test.createTestingModule({
        controllers: [SuppliersController, ReceiptsController, ReportsController],
        providers: [
          SuppliersService, ReceiptsService, ReportsService,
          {
            provide: SUPPLIERS_REPOSITORY,
            useValue: {
              findById: jest.fn((id: string, societyId: string) =>
                Promise.resolve(id === supplierId && societyId === 'society-a' ? { supplierId } : null)),
              findBySociety: jest.fn().mockResolvedValue([]),
            },
          },
          {
            provide: RECEIPTS_REPOSITORY,
            useValue: {
              findById: jest.fn((id: string, societyId: string) => {
                if (societyId !== 'society-a') return Promise.resolve(null);
                if (id === supplierReceiptId) {
                  return Promise.resolve({ receiptNumber: 1, supplierPaymentId: 'payment', paymentId: null });
                }
                if (id === clientReceiptId) {
                  return Promise.resolve({ receiptNumber: 2, supplierPaymentId: null, paymentId: 'payment' });
                }
                return Promise.resolve(null);
              }),
            },
          },
          { provide: DataSource, useValue: {} },
          { provide: RouteSheetsService, useValue: {} },
          { provide: PaymentsService, useValue: {} },
          { provide: InstallmentsService, useValue: {} },
          { provide: FailedVisitsService, useValue: {} },
          { provide: CashboxService, useValue: {} },
          { provide: CashMovementsService, useValue: {} },
          { provide: SupplierPaymentsService, useValue: {} },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({
          canActivate: (context: ExecutionContext) => {
            context.switchToHttp().getRequest<{ user: JwtPayload }>().user = user;
            return true;
          },
        })
        .compile();
      app = module.createNestApplication();
      await app.init();
    });

    afterAll(async () => {
      await app.close();
    });

    it.each([
      [StaffRole.ADMIN, true],
      [StaffRole.MANAGER, true],
      [StaffRole.SUPER_ADMIN, true],
      [StaffRole.SELLER, false],
      [StaffRole.COLLECTOR, false],
    ])('aplica permisos del rol %s sin alterar recibos de clientes', async (role, allowed) => {
      user.role = role;
      user.societyId = 'society-a';
      const server = app.getHttpServer();
      await request(server).get('/suppliers').expect(200);
      await request(server).get(`/suppliers/${supplierId}`).expect(allowed ? 200 : 403);
      await request(server).get(`/receipts/${supplierReceiptId}`).expect(allowed ? 200 : 403);
      await request(server).get(`/receipts/${supplierReceiptId}/pdf`).expect(allowed ? 200 : 403);
      await request(server).get(`/reports/receipts/${supplierReceiptId}/pdf`).expect(allowed ? 200 : 403);
      await request(server).get(`/receipts/${clientReceiptId}`).expect(200);
      await request(server).get(`/receipts/${clientReceiptId}/pdf`).expect(200);
      await request(server).get(`/reports/receipts/${clientReceiptId}/pdf`).expect(allowed ? 200 : 403);
    });

    it('mantiene el aislamiento por sociedad para roles autorizados', async () => {
      user.role = StaffRole.SUPER_ADMIN;
      user.societyId = 'society-b';
      const server = app.getHttpServer();
      await request(server).get(`/suppliers/${supplierId}`).expect(404);
      await request(server).get(`/receipts/${supplierReceiptId}`).expect(404);
      await request(server).get(`/receipts/${supplierReceiptId}/pdf`).expect(404);
      await request(server).get(`/reports/receipts/${supplierReceiptId}/pdf`).expect(404);
    });
  });
});
