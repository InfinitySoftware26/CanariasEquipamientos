import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { Product } from "../entities/product.entity";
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
  const manager = {
    getRepository: jest.fn((entity: typeof Product | typeof ProductPriceHistory) =>
      entity === Product ? productRepository : historyRepository,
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
