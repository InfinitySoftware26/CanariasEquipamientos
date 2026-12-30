import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { IProductsRepository, PRODUCTS_REPOSITORY } from '../interfaces/products-repository.interface';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';
import { Product } from '../entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCTS_REPOSITORY) private readonly productsRepo: IProductsRepository,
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

  create(dto: CreateProductDto, societyId: string): Promise<Product> {
    this.assertSociety(societyId);
    return this.productsRepo.create({ ...dto, societyId });
  }

  async update(id: string, dto: UpdateProductDto, societyId: string): Promise<Product> {
    await this.findById(id, societyId);
    return this.productsRepo.update(id, societyId, dto);
  }

  async deactivate(id: string, societyId: string): Promise<void> {
    await this.findById(id, societyId);
    await this.productsRepo.softDelete(id, societyId);
  }

  private assertSociety(societyId: string): void {
    if (!societyId) throw new ForbiddenException('Seleccioná una sociedad');
  }
}
