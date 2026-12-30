import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Product } from "../../products/entities/product.entity";
import { StockRequirementStatus } from "../enums/stock-requirement-status.enum";

@Entity("STOCK_REQUIREMENTS")
@Unique("UQ_stock_requirement_sale_product", ["saleProductId"])
export class StockRequirement {
  @PrimaryGeneratedColumn("uuid", { name: "stock_requirement_id" })
  stockRequirementId!: string;

  @Column({ name: "sale_id", type: "uuid" })
  saleId!: string;

  @Column({ name: "sale_product_id", type: "uuid" })
  saleProductId!: string;

  @Column({ name: "product_id", type: "uuid" })
  productId!: string;

  @ManyToOne(() => Product, { nullable: false })
  @JoinColumn({ name: "product_id" })
  product!: Product;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ name: "requested_quantity", type: "integer" })
  requestedQuantity!: number;

  @Column({ name: "ordered_quantity", type: "integer", default: 0 })
  orderedQuantity!: number;

  @Column({ name: "reserved_quantity", type: "integer", default: 0 })
  reservedQuantity!: number;

  @Column({ name: "received_quantity", type: "integer", default: 0 })
  receivedQuantity!: number;

  @Column({
    type: "varchar",
    length: 16,
    default: StockRequirementStatus.PENDING,
  })
  status!: StockRequirementStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
