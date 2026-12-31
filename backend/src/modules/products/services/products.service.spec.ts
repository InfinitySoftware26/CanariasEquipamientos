import "reflect-metadata";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { ROLES_KEY } from "../../../common/decorators/roles.decorator";
import { StaffRole } from "../../../common/enums/staff-role.enum";
import { Product } from "../entities/product.entity";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { ProductsController } from "../controllers/products.controller";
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

  it("requires a society before product reads or writes", async () => {
    expect(() => service.findAll("")).toThrow(ForbiddenException);
    await expect(
      service.create(
        { name: "TV", brand: "Marca", model: "Modelo", price: 100 },
        "",
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.findById("product", "")).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(productsRepo.findAll).not.toHaveBeenCalled();
    expect(productsRepo.findById).not.toHaveBeenCalled();
    expect(productsRepo.create).not.toHaveBeenCalled();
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

  it("only permits active suppliers for new associations", async () => {
    const inactive = Object.assign(new Supplier(), {
      supplierId: "inactive",
      societyId: "society",
      active: false,
    });
    suppliersRepo.findBySociety.mockImplementation(async (_societyId, activeOnly) =>
      activeOnly ? [] : [inactive],
    );
    const dto = {
      name: "TV",
      brand: "Marca",
      model: "Modelo",
      price: 100,
      supplierId: "inactive",
    };
    await expect(service.create(dto, "society")).rejects.toBeInstanceOf(BadRequestException);
    expect(suppliersRepo.findBySociety).toHaveBeenCalledWith("society", true);
    expect(productsRepo.create).not.toHaveBeenCalled();

    productsRepo.findById.mockResolvedValue(Object.assign(new Product(), {
      productId: "product",
      societyId: "society",
      supplierId: "other",
    }));
    await expect(service.update("product", { supplierId: "inactive" }, "society", "staff"))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(productsRepo.update).not.toHaveBeenCalled();
  });

  it("preserves an existing inactive supplier when editing other data", async () => {
    productsRepo.findById.mockResolvedValue(Object.assign(new Product(), {
      productId: "product",
      societyId: "society",
      supplierId: "inactive",
    }));
    suppliersRepo.findBySociety.mockResolvedValue([Object.assign(new Supplier(), {
      supplierId: "inactive",
      societyId: "society",
      active: false,
    })]);
    productsRepo.update.mockResolvedValue(Object.assign(new Product(), {
      productId: "product",
      supplierId: "inactive",
    }));

    await service.update("product", { name: "Actualizado", supplierId: "inactive" }, "society", "staff");
    expect(suppliersRepo.findBySociety).toHaveBeenCalledWith("society", false);
    expect(productsRepo.update).toHaveBeenCalledWith(
      "product", "society", { name: "Actualizado", supplierId: "inactive" }, "staff",
    );
  });

  it("permits an active supplier belonging to the selected society", async () => {
    suppliersRepo.findBySociety.mockResolvedValue([Object.assign(new Supplier(), {
      supplierId: "active",
      societyId: "society",
      active: true,
    })]);
    productsRepo.create.mockResolvedValue(Object.assign(new Product(), { supplierId: "active" }));
    await service.create({
      name: "TV", brand: "Marca", model: "Modelo", price: 100, supplierId: "active",
    }, "society");
    expect(suppliersRepo.findBySociety).toHaveBeenCalledWith("society", true);
    expect(productsRepo.create).toHaveBeenCalledWith(expect.objectContaining({ supplierId: "active", societyId: "society" }));
  });

  it("allows products without an associated supplier", async () => {
    productsRepo.create.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
        supplierId: null,
      }),
    );

    await service.create(
      {
        name: "TV",
        brand: "Marca",
        model: "Modelo",
        price: 100,
      },
      "society",
    );

    expect(suppliersRepo.findBySociety).not.toHaveBeenCalled();
    expect(productsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ societyId: "society" }),
    );
  });

  it("scopes product reads and hides products from other societies", async () => {
    productsRepo.findById.mockResolvedValue(null);

    await expect(
      service.findById("other-product", "society"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(productsRepo.findById).toHaveBeenCalledWith(
      "other-product",
      "society",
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
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
        price: 150,
      }),
    );

    await service.update(
      "product",
      { price: 150 },
      "society",
      "staff",
    );

    expect(productsRepo.update).toHaveBeenCalledWith(
      "product",
      "society",
      { price: 150 },
      "staff",
    );
  });

  it("applies bulk price changes only within the active society", async () => {
    productsRepo.bulkIncreasePrices.mockResolvedValue({ updatedCount: 2 });

    await service.bulkIncreasePrices({ percentage: 10 }, "society", "staff");

    expect(productsRepo.bulkIncreasePrices).toHaveBeenCalledWith(
      "society",
      "staff",
      10,
      [],
      true,
    );
  });

  it("scopes price history through the product's society", async () => {
    productsRepo.findById.mockResolvedValue(null);

    await expect(
      service.findPriceHistory("other-product", "society"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(productsRepo.findPriceHistory).not.toHaveBeenCalled();
  });

  it("returns paginated sales history only after society validation", async () => {
    productsRepo.findById.mockResolvedValue(
      Object.assign(new Product(), {
        productId: "product",
        societyId: "society",
      }),
    );
    productsRepo.findSalesHistory.mockResolvedValue({ items: [], total: 0 });

    await expect(
      service.findSalesHistory("product", "society", {
        page: 2,
        limit: 5,
      }),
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

  it("keeps product listing available to sellers but restricts management", () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, ProductsController.prototype.findAll),
    ).toContain(StaffRole.SELLER);
    for (const method of ["findOne", "create", "update", "deactivate"] as const) {
      expect(
        Reflect.getMetadata(ROLES_KEY, ProductsController.prototype[method]),
      ).toEqual(
        expect.arrayContaining([
          StaffRole.ADMIN,
          StaffRole.MANAGER,
          StaffRole.SUPER_ADMIN,
        ]),
      );
      expect(
        Reflect.getMetadata(ROLES_KEY, ProductsController.prototype[method]),
      ).not.toContain(StaffRole.SELLER);
    }
  });
});
