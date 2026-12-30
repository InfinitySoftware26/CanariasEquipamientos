import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Product } from "../entities/product.entity";
import { IProductsRepository } from "../interfaces/products-repository.interface";
import { ISuppliersRepository } from "../../suppliers/interfaces/suppliers-repository.interface";
import { SuppliersService } from "../../suppliers/services/suppliers.service";
import { ProductsService } from "./products.service";

describe("ProductsService supplier and society scope", () => {
  const productsRepo: jest.Mocked<IProductsRepository> = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    findPriceHistory: jest.fn(),
    bulkIncreasePrices: jest.fn(),
    findSalesHistory: jest.fn(),
    findProductStatistics: jest.fn(),
    findTopSellingProducts: jest.fn(),
  };
  const suppliersRepo: jest.Mocked<ISuppliersRepository> = {
    create: jest.fn(),
    findById: jest.fn(),
    findBySociety: jest.fn(),
    update: jest.fn(),
    setActive: jest.fn(),
  };
  const suppliersService = new SuppliersService(suppliersRepo);
  let service: ProductsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService(productsRepo, suppliersService);
  });

  it("rejects a supplier that is not available in the active society", async () => {
    suppliersRepo.findBySociety.mockResolvedValue([]);

    await expect(
      service.create(
        {
          name: "TV",
          brand: "Marca",
          model: "Modelo",
          price: 100,
          supplierId: "supplier-other-society",
        },
        "society",
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(productsRepo.create).not.toHaveBeenCalled();
  });

  it("does not return products belonging to another society", async () => {
    productsRepo.findById.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "other-society",
      }),
    );

    await expect(service.findById("product", "society")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("allows products without an associated supplier", async () => {
    productsRepo.create.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
        supplierId: null,
        isReturned: false,
      }),
    );

    await service.create(
      {
        name: "TV",
        brand: "Marca",
        model: "Modelo",
        price: 100,
        isReturned: false,
      },
      "society",
    );

    expect(suppliersRepo.findBySociety).not.toHaveBeenCalled();
    expect(productsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ societyId: "society", isReturned: false }),
    );
  });

  it("records the user who changed an individual product price", async () => {
    productsRepo.findById.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
      }),
    );
    productsRepo.update.mockResolvedValue(
      Object.assign(new Product(), { productId: "product", price: 150 }),
    );

    await service.update("product", { price: 150 }, "society", "staff");

    expect(productsRepo.update).toHaveBeenCalledWith(
      "product",
      { price: 150 },
      "staff",
    );
  });

  it("applies bulk price changes only within the active society", async () => {
    productsRepo.bulkIncreasePrices.mockResolvedValue({ updatedCount: 2 });

    await service.bulkIncreasePrices(
      { percentage: 10 },
      "society",
      "staff",
    );

    expect(productsRepo.bulkIncreasePrices).toHaveBeenCalledWith(
      "society",
      "staff",
      10,
      [],
      true,
    );
  });

  it("scopes price history through the product's society", async () => {
    productsRepo.findById.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "other-society",
      }),
    );

    await expect(
      service.findPriceHistory("product", "society"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(productsRepo.findPriceHistory).not.toHaveBeenCalled();
  });

  it("returns paginated product sales history only after society validation", async () => {
    productsRepo.findById.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
      }),
    );
    productsRepo.findSalesHistory.mockResolvedValue({
      items: [],
      total: 0,
    });

    await expect(
      service.findSalesHistory("product", "society", { page: 2, limit: 5 }),
    ).resolves.toEqual({ items: [], total: 0, page: 2, limit: 5 });
    expect(productsRepo.findSalesHistory).toHaveBeenCalledWith(
      "product",
      "society",
      { page: 2, limit: 5 },
    );
  });

  it("rejects an invalid sales statistics date range", async () => {
    await expect(
      service.findTopSellingProducts("society", {
        from: "2026-02-02",
        to: "2026-02-01",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(productsRepo.findTopSellingProducts).not.toHaveBeenCalled();
  });
});
