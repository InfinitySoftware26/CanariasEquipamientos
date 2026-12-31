import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { Supplier } from '../../suppliers/entities/supplier.entity';
import { ProductPriceHistory } from '../entities/product-price-history.entity';
import { SaleProduct } from '../../sales/entities/sale-product.entity';
import { SaleStatus } from '../../../common/enums/sale-status.enum';
import { IProductsRepository } from '../interfaces/products-repository.interface';
import {
  ProductSalesQueryDto,
  TopSellingProductsQueryDto,
} from '../dto/product-sales-query.dto';
import {
  ProductSalesHistoryRow,
  TopSellingProductRow,
} from '../interfaces/products-repository.interface';
import { ProductStatus } from '../../../common/enums/product-status.enum';

@Injectable()
export class ProductsRepository implements IProductsRepository {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    @InjectRepository(ProductPriceHistory)
    private readonly priceHistoryRepo: Repository<ProductPriceHistory>,
    @InjectRepository(SaleProduct)
    private readonly saleProductRepo: Repository<SaleProduct>,
    private readonly dataSource: DataSource,
  ) {}

  findAll(societyId: string): Promise<Product[]> {
    return this.repo.find({
      where: { societyId, status: ProductStatus.ACTIVE },
      order: { name: 'ASC' },
    });
  }

  findById(id: string, societyId: string): Promise<Product | null> {
    return this.repo.findOne({ where: { productId: id, societyId } });
  }

  async create(data: Partial<Product>): Promise<Product> {
    if (!data.supplierId) return this.repo.save(this.repo.create(data));
    if (!data.societyId) throw new BadRequestException('Seleccioná una sociedad');
    const societyId = data.societyId;
    const supplierId = data.supplierId;
    return this.dataSource.transaction(async (manager) => {
      await this.lockSupplier(manager, supplierId, societyId, false);
      const products = manager.getRepository(Product);
      return products.save(products.create(data));
    });
  }

  async update(
    id: string,
    societyId: string,
    data: Partial<Product>,
    changedBy: string,
  ): Promise<Product> {
    return this.dataSource.transaction(async (manager) => {
      const products = manager.getRepository(Product);
      const history = manager.getRepository(ProductPriceHistory);
      const product = await products.findOne({
        where: { productId: id, societyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw new NotFoundException(`Producto ${id} no encontrado`);

      if (data.supplierId) {
        await this.lockSupplier(
          manager,
          data.supplierId,
          societyId,
          data.supplierId === product.supplierId,
        );
      }

      const previousPrice = Number(product.price);
      Object.assign(product, data);
      const updatedProduct = await products.save(product);
      const newPrice = Number(updatedProduct.price);
      if (data.price !== undefined && previousPrice !== newPrice) {
        await history.save(
          history.create({
            productId: id,
            societyId: product.societyId,
            changedBy,
            previousPrice,
            newPrice,
            changeType: 'individual',
          }),
        );
      }

      return updatedProduct;
    });
  }

  private async lockSupplier(
    manager: EntityManager,
    supplierId: string,
    societyId: string,
    allowInactive: boolean,
  ): Promise<void> {
    const supplier = await manager.getRepository(Supplier).findOne({
      where: { supplierId, societyId, ...(allowInactive ? {} : { active: true }) },
      lock: { mode: 'pessimistic_read' },
    });
    if (!supplier) {
      throw new BadRequestException(
        'El proveedor seleccionado no existe, está inactivo o no pertenece a la sociedad activa.',
      );
    }
  }

  async softDelete(id: string, societyId: string): Promise<void> {
    await this.repo.update({ productId: id, societyId }, { status: ProductStatus.INACTIVE });
  }

  findPriceHistory(
    productId: string,
    societyId: string,
  ): Promise<ProductPriceHistory[]> {
    return this.priceHistoryRepo.find({
      where: { productId, societyId },
      order: { createdAt: 'DESC' },
    });
  }

  async bulkIncreasePrices(
    societyId: string,
    changedBy: string,
    percentage: number,
    productIds: string[],
    includeReturned: boolean,
  ): Promise<{ updatedCount: number }> {
    return this.dataSource.transaction(async (manager) => {
      const productsRepo = manager.getRepository(Product);
      const historyRepo = manager.getRepository(ProductPriceHistory);
      const query = productsRepo
        .createQueryBuilder('product')
        .where('product.societyId = :societyId', { societyId })
        .andWhere('product.status = :status', { status: ProductStatus.ACTIVE })
        .setLock('pessimistic_write');

      if (productIds.length > 0) {
        query.andWhere('product.productId IN (:...productIds)', { productIds });
      } else if (!includeReturned) {
        query.andWhere('product.isReturned = false');
      }

      const products = await query.getMany();
      if (productIds.length > 0 && products.length !== productIds.length) {
        throw new NotFoundException(
          'Uno o más productos no están activos en la sociedad actual.',
        );
      }

      const eligibleProducts = includeReturned
        ? products
        : products.filter((product) => !product.isReturned);
      const changes = eligibleProducts.flatMap((product) => {
        const previousPrice = Number(product.price);
        const newPrice =
          Math.round(previousPrice * (1 + percentage / 100) * 100) / 100;
        if (!Number.isFinite(newPrice) || newPrice > 9_999_999_999.99) {
          throw new BadRequestException(
            `El aumento supera el precio máximo permitido para ${product.name}.`,
          );
        }
        if (newPrice === previousPrice) return [];

        product.price = newPrice;
        return [
          historyRepo.create({
            productId: product.productId,
            societyId,
            changedBy,
            previousPrice,
            newPrice,
            changeType: 'bulk',
          }),
        ];
      });

      if (changes.length > 0) {
        await productsRepo.save(eligibleProducts);
        await historyRepo.save(changes);
      }

      return { updatedCount: changes.length };
    });
  }

  async findSalesHistory(
    productId: string,
    societyId: string,
    query: ProductSalesQueryDto,
  ): Promise<{ items: ProductSalesHistoryRow[]; total: number }> {
    const sales = this.confirmedSalesQuery(societyId, query.from, query.to)
      .andWhere('saleProduct.productId = :productId', { productId })
      .select('sale.saleId', 'saleId')
      .addSelect('sale.saleDate', 'saleDate')
      .addSelect(
        "concat_ws(' ', NULLIF(client.name, ''), NULLIF(client.surname, ''))",
        'clientName',
      )
      .addSelect('seller.name', 'sellerName')
      .addSelect('saleProduct.quantity', 'quantity')
      .addSelect('saleProduct.unitPrice', 'unitPrice')
      .addSelect('saleProduct.subtotal', 'subtotal')
      .orderBy('sale.saleDate', 'DESC')
      .addOrderBy('sale.saleId', 'DESC');

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [items, count] = await Promise.all([
      sales
        .clone()
        .skip((page - 1) * limit)
        .take(limit)
        .getRawMany<ProductSalesHistoryRow>(),
      sales
        .clone()
        .orderBy()
        .select('COUNT(*)', 'total')
        .getRawOne<{ total: string }>(),
    ]);

    return { items, total: Number(count?.total ?? 0) };
  }

  async findProductStatistics(
    productId: string,
    societyId: string,
    from?: string,
    to?: string,
  ) {
    const result = await this.confirmedSalesQuery(societyId, from, to)
      .andWhere('saleProduct.productId = :productId', { productId })
      .select('COALESCE(SUM(saleProduct.quantity), 0)', 'unitsSold')
      .addSelect('COUNT(DISTINCT sale.saleId)', 'salesCount')
      .addSelect('COALESCE(SUM(saleProduct.subtotal), 0)', 'totalSalesAmount')
      .getRawOne<{
        unitsSold: string;
        salesCount: string;
        totalSalesAmount: string;
      }>();

    return {
      productId,
      unitsSold: Number(result?.unitsSold ?? 0),
      salesCount: Number(result?.salesCount ?? 0),
      totalSalesAmount: Number(result?.totalSalesAmount ?? 0),
    };
  }

  async findTopSellingProducts(
    societyId: string,
    query: TopSellingProductsQueryDto,
  ): Promise<TopSellingProductRow[]> {
    const sales = this.confirmedSalesQuery(societyId, query.from, query.to)
      .innerJoin('saleProduct.product', 'product')
      .andWhere('product.societyId = :societyId', { societyId });

    if (query.includeReturned !== 'true') {
      sales.andWhere('product.isReturned = false');
    }

    const results = await sales
      .select('product.productId', 'productId')
      .addSelect('product.name', 'name')
      .addSelect('product.brand', 'brand')
      .addSelect('product.model', 'model')
      .addSelect('COALESCE(SUM(saleProduct.quantity), 0)', 'unitsSold')
      .addSelect('COUNT(DISTINCT sale.saleId)', 'salesCount')
      .addSelect(
        'COALESCE(SUM(saleProduct.subtotal), 0)',
        'totalSalesAmount',
      )
      .groupBy('product.productId')
      .addGroupBy('product.name')
      .addGroupBy('product.brand')
      .addGroupBy('product.model')
      .orderBy('SUM(saleProduct.quantity)', 'DESC')
      .addOrderBy('SUM(saleProduct.subtotal)', 'DESC')
      .addOrderBy('product.name', 'ASC')
      .take(query.limit ?? 10)
      .getRawMany<{
        productId: string;
        name: string;
        brand: string;
        model: string;
        unitsSold: string;
        salesCount: string;
        totalSalesAmount: string;
      }>();

    return results.map((item) => ({
      ...item,
      unitsSold: Number(item.unitsSold),
      salesCount: Number(item.salesCount),
      totalSalesAmount: Number(item.totalSalesAmount),
    }));
  }

  private confirmedSalesQuery(
    societyId: string,
    from?: string,
    to?: string,
  ) {
    const query = this.saleProductRepo
      .createQueryBuilder('saleProduct')
      .innerJoin('saleProduct.sale', 'sale')
      .innerJoin('sale.client', 'client')
      .innerJoin('sale.staff', 'seller')
      .where('sale.societyId = :societyId', { societyId })
      .andWhere('sale.status IN (:...statuses)', {
        statuses: [
          SaleStatus.PENDING_DELIVERY,
          SaleStatus.DELIVERED,
          SaleStatus.CLOSED,
        ],
      });

    if (from) query.andWhere('sale.saleDate >= :from', { from });
    if (to) {
      const endDate = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        endDate.setUTCHours(23, 59, 59, 999);
      }
      query.andWhere('sale.saleDate <= :to', { to: endDate });
    }

    return query;
  }
}
