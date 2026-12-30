import { ExecutionContext, ForbiddenException, INestApplication, NotFoundException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request = require('supertest');
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { ProductStatus } from '../../../common/enums/product-status.enum';
import { StaffRole } from '../../../common/enums/staff-role.enum';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ProductsController } from '../controllers/products.controller';
import { Product } from '../entities/product.entity';
import { IProductsRepository, PRODUCTS_REPOSITORY } from '../interfaces/products-repository.interface';
import { ProductsRepository } from '../repositories/products.repository';
import { ProductsService } from './products.service';

describe('ProductsService society access', () => {
  let repository: jest.Mocked<IProductsRepository>;
  let service: ProductsService;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    };
    service = new ProductsService(repository);
  });

  it('reads and modifies products only within the selected society', async () => {
    const product = Object.assign(new Product(), { productId: 'product', societyId: 'society' });
    repository.findById.mockResolvedValue(product);
    repository.update.mockResolvedValue(product);

    await expect(service.findById('product', 'society')).resolves.toBe(product);
    await service.update('product', { name: 'Updated' }, 'society');
    await service.deactivate('product', 'society');

    expect(repository.findById).toHaveBeenCalledWith('product', 'society');
    expect(repository.update).toHaveBeenCalledWith('product', 'society', { name: 'Updated' });
    expect(repository.softDelete).toHaveBeenCalledWith('product', 'society');
  });

  it('does not read or modify a product outside the selected society', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findById('other-product', 'society')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update('other-product', { name: 'Updated' }, 'society')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.deactivate('other-product', 'society')).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.softDelete).not.toHaveBeenCalled();
  });

  it('rejects a missing society before querying or creating products', async () => {
    expect(() => service.findAll('')).toThrow(ForbiddenException);
    expect(() => service.create({ name: 'Name', brand: 'Brand', model: 'Model', price: 1 }, '')).toThrow(ForbiddenException);
    await expect(service.findById('product', '')).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.findAll).not.toHaveBeenCalled();
    expect(repository.findById).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe('ProductsRepository society filters', () => {
  it('includes society in reads and mutations', async () => {
    const product = Object.assign(new Product(), { productId: 'product', societyId: 'society' });
    const repo = {
      findOne: jest.fn().mockResolvedValue(product),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      findOneOrFail: jest.fn().mockResolvedValue(product),
    };
    const module = await Test.createTestingModule({
      providers: [ProductsRepository, { provide: getRepositoryToken(Product), useValue: repo }],
    }).compile();
    const repository = module.get(ProductsRepository);

    await repository.findById('product', 'society');
    await repository.update('product', 'society', { name: 'Updated' });
    await repository.softDelete('product', 'society');

    expect(repo.findOne).toHaveBeenCalledWith({ where: { productId: 'product', societyId: 'society' } });
    expect(repo.update).toHaveBeenCalledWith({ productId: 'product', societyId: 'society' }, { name: 'Updated' });
    expect(repo.update).toHaveBeenCalledWith({ productId: 'product', societyId: 'society' }, { status: ProductStatus.INACTIVE });
    expect(repo.findOneOrFail).toHaveBeenCalledWith({ where: { productId: 'product', societyId: 'society' } });
    await module.close();
  });
});

describe('ProductsController roles', () => {
  it('allows sellers to list for sales but restricts product management', () => {
    expect(Reflect.getMetadata(ROLES_KEY, ProductsController.prototype.findAll)).toEqual([
      StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN, StaffRole.SELLER,
    ]);
    for (const method of ['findOne', 'create', 'update', 'deactivate'] as const) {
      expect(Reflect.getMetadata(ROLES_KEY, ProductsController.prototype[method])).toEqual([
        StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN,
      ]);
    }
  });
});

describe('Products HTTP access', () => {
  const productId = 'c0a80101-0000-4000-8000-000000000001';
  const product = Object.assign(new Product(), { productId, societyId: 'society-a', status: ProductStatus.ACTIVE });
  let app: INestApplication;
  let user: { role: StaffRole; societyId: string };
  const repository: jest.Mocked<IProductsRepository> = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [ProductsService, { provide: PRODUCTS_REPOSITORY, useValue: repository }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest().user = user;
          return true;
        },
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    user = { role: StaffRole.ADMIN, societyId: 'society-a' };
    repository.findAll.mockResolvedValue([product]);
    repository.findById.mockImplementation(async (id, societyId) =>
      id === productId && societyId === product.societyId ? product : null,
    );
    repository.create.mockResolvedValue(product);
    repository.update.mockResolvedValue(product);
  });

  afterAll(async () => {
    await app.close();
  });

  it('permits seller listing but denies seller detail and collector listing', async () => {
    user.role = StaffRole.SELLER;
    await request(app.getHttpServer()).get('/products').expect(200);
    await request(app.getHttpServer()).get(`/products/${productId}`).expect(403);
    await request(app.getHttpServer()).post('/products').send({ name: 'A', brand: 'B', model: 'C', price: 1 }).expect(403);
    user.role = StaffRole.COLLECTOR;
    await request(app.getHttpServer()).get('/products').expect(403);
  });

  it('rejects cross-society detail, update and deactivation', async () => {
    user.societyId = 'society-b';
    await request(app.getHttpServer()).get(`/products/${productId}`).expect(404);
    await request(app.getHttpServer()).patch(`/products/${productId}`).send({ name: 'Other' }).expect(404);
    await request(app.getHttpServer()).delete(`/products/${productId}`).expect(404);
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.softDelete).not.toHaveBeenCalled();
  });

  it('creates, reads and deactivates in the selected society', async () => {
    await request(app.getHttpServer()).post('/products').send({ name: 'A', brand: 'B', model: 'C', price: 10 }).expect(201);
    expect(repository.create).toHaveBeenCalledWith({ name: 'A', brand: 'B', model: 'C', price: 10, societyId: 'society-a' });
    await request(app.getHttpServer()).get(`/products/${productId}`).expect(200);
    await request(app.getHttpServer()).delete(`/products/${productId}`).expect(204);
    expect(repository.softDelete).toHaveBeenCalledWith(productId, 'society-a');
    await request(app.getHttpServer()).post('/products').send({ name: 'A', brand: 'B', model: 'C', price: 0 }).expect(400);
  });
});
