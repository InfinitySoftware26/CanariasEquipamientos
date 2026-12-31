import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { Product } from "../entities/product.entity";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { ProductPriceHistory } from "../entities/product-price-history.entity";
import { SaleProduct } from "../../sales/entities/sale-product.entity";
import { ProductsRepository } from "./products.repository";

describe("ProductsRepository price updates", () => {
  const queryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    setLock: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };
  const productRepository = {
    findOne: jest.fn(),
    create: jest.fn((record) => record),
    save: jest.fn(),
    createQueryBuilder: jest.fn(() => queryBuilder),
  };
  const historyRepository = {
    create: jest.fn((record) => record),
    save: jest.fn(),
  };
  const saleProductRepository = {
    createQueryBuilder: jest.fn(),
  };
  const supplierRepository = { findOne: jest.fn() };
  const manager = {
    getRepository: jest.fn((entity: typeof Product | typeof ProductPriceHistory | typeof Supplier) =>
      entity === Product ? productRepository : entity === Supplier ? supplierRepository : historyRepository,
    ),
  };
  const dataSource = {
    transaction: jest.fn((callback) => callback(manager)),
  };
  let repository: ProductsRepository;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        ProductsRepository,
        { provide: getRepositoryToken(Product), useValue: productRepository },
        {
          provide: getRepositoryToken(ProductPriceHistory),
          useValue: historyRepository,
        },
        {
          provide: getRepositoryToken(SaleProduct),
          useValue: saleProductRepository,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    repository = module.get(ProductsRepository);
  });

  it("writes an individual price audit in the same transaction", async () => {
    const product = Object.assign(new Product(), {
      productId: "product",
      societyId: "society",
      price: 100,
    });
    productRepository.findOne.mockResolvedValue(product);
    productRepository.save.mockImplementation(async (updated) => updated);
    historyRepository.save.mockResolvedValue(undefined);

    await repository.update("product", "society", { price: 125 }, "staff");

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(productRepository.findOne).toHaveBeenCalledWith({
      where: { productId: "product", societyId: "society" },
      lock: { mode: "pessimistic_write" },
    });
    expect(historyRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: "product",
        societyId: "society",
        changedBy: "staff",
        previousPrice: 100,
        newPrice: 125,
        changeType: "individual",
      }),
    );
  });

  it("updates the supplier without creating price or stock movements", async () => {
    const product = Object.assign(new Product(), {
      productId: "product",
      societyId: "society",
      supplierId: "previous",
      price: 100,
    });
    productRepository.findOne.mockResolvedValue(product);
    productRepository.save.mockImplementation(async (updated) => updated);
    supplierRepository.findOne.mockResolvedValue({ supplierId: "new", active: true });

    await repository.update("product", "society", { supplierId: "new" }, "staff");

    expect(productRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ supplierId: "new" }),
    );
    expect(supplierRepository.findOne).toHaveBeenCalledWith({
      where: { supplierId: "new", societyId: "society", active: true },
      lock: { mode: "pessimistic_read" },
    });
    expect(manager.getRepository).toHaveBeenCalledTimes(3);
    expect(manager.getRepository).toHaveBeenCalledWith(Product);
    expect(manager.getRepository).toHaveBeenCalledWith(ProductPriceHistory);
    expect(manager.getRepository).toHaveBeenCalledWith(Supplier);
    expect(historyRepository.save).not.toHaveBeenCalled();
  });

  it("rechaza la asociación si el proveedor se desactivó antes de guardar", async () => {
    productRepository.findOne.mockResolvedValue(Object.assign(new Product(), {
      productId: "product", societyId: "society", supplierId: "previous", price: 100,
    }));
    supplierRepository.findOne.mockResolvedValue(null);

    await expect(repository.update("product", "society", { supplierId: "inactive" }, "staff"))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(productRepository.save).not.toHaveBeenCalled();
  });

  it("conserva un proveedor inactivo que sigue asociado al producto bloqueado", async () => {
    productRepository.findOne.mockResolvedValue(Object.assign(new Product(), {
      productId: "product", societyId: "society", supplierId: "inactive", price: 100,
    }));
    productRepository.save.mockImplementation(async (updated) => updated);
    supplierRepository.findOne.mockResolvedValue({ supplierId: "inactive", active: false });

    await repository.update("product", "society", { name: "Actualizado", supplierId: "inactive" }, "staff");
    expect(supplierRepository.findOne).toHaveBeenCalledWith({
      where: { supplierId: "inactive", societyId: "society" },
      lock: { mode: "pessimistic_read" },
    });
    expect(productRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Actualizado", supplierId: "inactive" }),
    );
  });

  it("mantiene la asociación histórica al editar sin enviar supplierId", async () => {
    productRepository.findOne.mockResolvedValue(Object.assign(new Product(), {
      productId: "product", societyId: "society", supplierId: "inactive", price: 100,
    }));
    productRepository.save.mockImplementation(async (updated) => updated);
    await repository.update("product", "society", { name: "Actualizado" }, "staff");
    expect(productRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Actualizado", supplierId: "inactive" }),
    );
    expect(supplierRepository.findOne).not.toHaveBeenCalled();
  });

  it("bloquea un proveedor activo al crear un producto asociado", async () => {
    supplierRepository.findOne.mockResolvedValue({ supplierId: "active", active: true });
    productRepository.save.mockImplementation(async (created) => created);
    await repository.create({ name: "TV", societyId: "society", supplierId: "active" });
    expect(supplierRepository.findOne).toHaveBeenCalledWith({
      where: { supplierId: "active", societyId: "society", active: true },
      lock: { mode: "pessimistic_read" },
    });
    expect(productRepository.save).toHaveBeenCalledWith(expect.objectContaining({ supplierId: "active" }));
  });

  it("rechaza el alta si el proveedor se desactivó antes de guardar", async () => {
    supplierRepository.findOne.mockResolvedValue(null);
    await expect(repository.create({ name: "TV", societyId: "society", supplierId: "inactive" }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(productRepository.save).not.toHaveBeenCalled();
  });

  it("rounds bulk increases and does not change excluded returned products", async () => {
    const regular = Object.assign(new Product(), {
      productId: "regular",
      societyId: "society",
      name: "Regular",
      price: 100,
      isReturned: false,
    });
    const returned = Object.assign(new Product(), {
      productId: "returned",
      societyId: "society",
      name: "Returned",
      price: 200,
      isReturned: true,
    });
    queryBuilder.getMany.mockResolvedValue([regular, returned]);
    productRepository.save.mockResolvedValue([regular]);
    historyRepository.save.mockResolvedValue(undefined);

    const result = await repository.bulkIncreasePrices(
      "society",
      "staff",
      10,
      [],
      false,
    );

    expect(result).toEqual({ updatedCount: 1 });
    expect(regular.price).toBe(110);
    expect(returned.price).toBe(200);
    expect(productRepository.save).toHaveBeenCalledWith([regular]);
    expect(historyRepository.save).toHaveBeenCalledWith([
      expect.objectContaining({
        productId: "regular",
        previousPrice: 100,
        newPrice: 110,
        changeType: "bulk",
      }),
    ]);
  });

  it("rejects a bulk increase that exceeds the database price precision", async () => {
    queryBuilder.getMany.mockResolvedValue([
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
        name: "Expensive",
        price: 9_999_999_999,
        isReturned: false,
      }),
    ]);

    await expect(
      repository.bulkIncreasePrices("society", "staff", 10, [], true),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(productRepository.save).not.toHaveBeenCalled();
    expect(historyRepository.save).not.toHaveBeenCalled();
  });
});
