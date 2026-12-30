import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Product } from "../../products/entities/product.entity";
import { PurchaseOrder } from "./purchase-order.entity";
import { StockRequirement } from "./stock-requirement.entity";

@Entity("STOCK_PURCHASE_ORDER_ITEMS")
export class PurchaseOrderItem {
  @PrimaryGeneratedColumn("uuid", { name: "purchase_order_item_id" })
  purchaseOrderItemId!: string;

  @Column({ name: "purchase_order_id", type: "uuid" })
  purchaseOrderId!: string;

  @ManyToOne(() => PurchaseOrder, (order) => order.items, { nullable: false })
  @JoinColumn({ name: "purchase_order_id" })
  purchaseOrder!: PurchaseOrder;

  @Column({ name: "product_id", type: "uuid" })
  productId!: string;

  @ManyToOne(() => Product, { nullable: false })
  @JoinColumn({ name: "product_id" })
  product!: Product;

  @Column({ name: "stock_requirement_id", type: "uuid", nullable: true })
  stockRequirementId!: string | null;

  @ManyToOne(() => StockRequirement, { nullable: true })
  @JoinColumn({ name: "stock_requirement_id" })
  stockRequirement!: StockRequirement | null;

  @Column({ type: "integer" })
  quantity!: number;
}
