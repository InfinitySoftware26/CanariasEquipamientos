import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsController } from './controllers/products.controller';
import { ProductsService } from './services/products.service';
import { ProductsRepository } from './repositories/products.repository';
import { Product } from './entities/product.entity';
import { ProductPriceHistory } from './entities/product-price-history.entity';
import { SaleProduct } from '../sales/entities/sale-product.entity';
import { PRODUCTS_REPOSITORY } from './interfaces/products-repository.interface';
import { SuppliersModule } from '../suppliers/suppliers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, ProductPriceHistory, SaleProduct]),
    SuppliersModule,
  ],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    { provide: PRODUCTS_REPOSITORY, useClass: ProductsRepository },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
