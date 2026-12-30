import { Product } from '../entities/product.entity';
import { ProductPriceHistory } from '../entities/product-price-history.entity';
import { ProductSalesQueryDto, TopSellingProductsQueryDto } from '../dto/product-sales-query.dto';

export interface ProductSalesHistoryRow {
  saleId: string;
  saleDate: Date | string;
  clientName: string | null;
  sellerName: string | null;
  quantity: number | string;
  unitPrice: number | string;
  subtotal: number | string;
}

export interface ProductSalesStatistics {
  productId: string;
  unitsSold: number;
  salesCount: number;
  totalSalesAmount: number;
}

export interface TopSellingProductRow extends ProductSalesStatistics {
  name: string;
  brand: string;
  model: string;
}

export interface IProductsRepository {
  findAll(societyId: string): Promise<Product[]>;
  findById(id: string, societyId: string): Promise<Product | null>;
  create(data: Partial<Product>): Promise<Product>;
  update(
    id: string,
    societyId: string,
    data: Partial<Product>,
    changedBy: string,
  ): Promise<Product>;
  softDelete(id: string, societyId: string): Promise<void>;
  findPriceHistory(productId: string, societyId: string): Promise<ProductPriceHistory[]>;
  bulkIncreasePrices(
    societyId: string,
    changedBy: string,
    percentage: number,
    productIds: string[],
    includeReturned: boolean,
  ): Promise<{ updatedCount: number }>;
  findSalesHistory(
    productId: string,
    societyId: string,
    query: ProductSalesQueryDto,
  ): Promise<{ items: ProductSalesHistoryRow[]; total: number }>;
  findProductStatistics(
    productId: string,
    societyId: string,
    from?: string,
    to?: string,
  ): Promise<ProductSalesStatistics>;
  findTopSellingProducts(
    societyId: string,
    query: TopSellingProductsQueryDto,
  ): Promise<TopSellingProductRow[]>;
}

export const PRODUCTS_REPOSITORY = 'IProductsRepository';
