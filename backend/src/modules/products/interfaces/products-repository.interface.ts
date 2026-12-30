import { Product } from '../entities/product.entity';

export interface IProductsRepository {
  findAll(societyId: string): Promise<Product[]>;
  findById(id: string, societyId: string): Promise<Product | null>;
  create(data: Partial<Product>): Promise<Product>;
  update(id: string, societyId: string, data: Partial<Product>): Promise<Product>;
  softDelete(id: string, societyId: string): Promise<void>;
}

export const PRODUCTS_REPOSITORY = 'IProductsRepository';
