import {
  BadRequestException,
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { IProductsRepository, PRODUCTS_REPOSITORY } from '../interfaces/products-repository.interface';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { Product } from '../entities/product.entity';
import { ProductPriceHistory } from '../entities/product-price-history.entity';
import { BulkIncreasePricesDto } from '../dto/bulk-increase-prices.dto';
import {
  ProductSalesQueryDto,
  TopSellingProductsQueryDto,
} from '../dto/product-sales-query.dto';
import { SuppliersService } from '../../suppliers/services/suppliers.service';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCTS_REPOSITORY) private readonly productsRepo: IProductsRepository,
    private readonly suppliersService: SuppliersService,
  ) {}

  findAll(societyId: string): Promise<Product[]> {
    this.assertSociety(societyId);
    return this.productsRepo.findAll(societyId);
  }

  async findById(id: string, societyId: string): Promise<Product> {
    this.assertSociety(societyId);
    const product = await this.productsRepo.findById(id, societyId);
    if (!product) throw new NotFoundException(`Producto ${id} no encontrado`);
    return product;
  }

  async create(dto: CreateProductDto, societyId: string): Promise<Product> {
    this.assertSociety(societyId);
    await this.validateSupplier(dto.supplierId, societyId);
    return this.productsRepo.create({ ...dto, societyId });
  }

  async update(
    id: string,
    dto: UpdateProductDto,
    societyId: string,
    changedBy: string,
  ): Promise<Product> {
    this.assertSociety(societyId);
    const product = await this.findById(id, societyId);
    if (dto.supplierId !== undefined) {
      await this.validateSupplier(
        dto.supplierId,
        societyId,
        dto.supplierId === product.supplierId,
      );
    }
    return this.productsRepo.update(id, societyId, dto, changedBy);
  }

  async findPriceHistory(
    id: string,
    societyId: string,
  ): Promise<ProductPriceHistory[]> {
    await this.findById(id, societyId);
    return this.productsRepo.findPriceHistory(id, societyId);
  }

  bulkIncreasePrices(
    dto: BulkIncreasePricesDto,
    societyId: string,
    changedBy: string,
  ): Promise<{ updatedCount: number }> {
    this.assertSociety(societyId);
    return this.productsRepo.bulkIncreasePrices(
      societyId,
      changedBy,
      dto.percentage,
      dto.productIds ?? [],
      dto.includeReturned ?? true,
    );
  }

  async findSalesHistory(
    id: string,
    societyId: string,
    query: ProductSalesQueryDto,
  ) {
    await this.findById(id, societyId);
    this.validateDateRange(query.from, query.to);
    const result = await this.productsRepo.findSalesHistory(
      id,
      societyId,
      query,
    );
    return {
      ...result,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    };
  }

  async findProductStatistics(
    id: string,
    societyId: string,
    query: ProductSalesQueryDto,
  ) {
    await this.findById(id, societyId);
    this.validateDateRange(query.from, query.to);
    return this.productsRepo.findProductStatistics(
      id,
      societyId,
      query.from,
      query.to,
    );
  }

  async findTopSellingProducts(
    societyId: string,
    query: TopSellingProductsQueryDto,
  ) {
    this.assertSociety(societyId);
    this.validateDateRange(query.from, query.to);
    return this.productsRepo.findTopSellingProducts(societyId, query);
  }

  private validateDateRange(from?: string, to?: string): void {
    if (!from || !to) return;
    const start = Date.parse(from);
    const end = Date.parse(to);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
      throw new BadRequestException(
        "El período de fechas informado no es válido.",
      );
    }
  }

  async deactivate(id: string, societyId: string): Promise<void> {
    await this.findById(id, societyId);
    await this.productsRepo.softDelete(id, societyId);
  }

  private assertSociety(societyId: string): void {
    if (!societyId) {
      throw new ForbiddenException("Seleccioná una sociedad");
    }
  }

  private async validateSupplier(
    supplierId: string | null | undefined,
    societyId: string,
    allowInactive = false,
  ): Promise<void> {
    if (!supplierId) return;

    const suppliers = await this.suppliersService.findBySociety(societyId, !allowInactive);
    if (!suppliers.some((supplier) => supplier.supplierId === supplierId)) {
      throw new BadRequestException(
        'El proveedor seleccionado no existe, está inactivo o no pertenece a la sociedad activa.',
      );
    }
  }
}
