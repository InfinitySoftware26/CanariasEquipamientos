import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Product } from "../products/entities/product.entity";
import { SaleProduct } from "../sales/entities/sale-product.entity";
import { Staff } from "../staff/entities/staff.entity";
import { Supplier } from "../suppliers/entities/supplier.entity";
import { PurchaseOrder } from "./entities/purchase-order.entity";
import { PurchaseOrderItem } from "./entities/purchase-order-item.entity";
import { StockBalance } from "./entities/stock-balance.entity";
import { StockMovement } from "./entities/stock-movement.entity";
import { StockRequirement } from "./entities/stock-requirement.entity";
import { StockController } from "./controllers/stock.controller";
import { StockService } from "./services/stock.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      SaleProduct,
      Staff,
      Supplier,
      PurchaseOrder,
      PurchaseOrderItem,
      StockBalance,
      StockMovement,
      StockRequirement,
    ]),
  ],
  controllers: [StockController],
  providers: [StockService],
  exports: [StockService],
})
export class StockModule {}
