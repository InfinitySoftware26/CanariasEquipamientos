import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Product } from "../../products/entities/product.entity";
import { StockMovementType } from "../enums/stock-movement-type.enum";

@Entity("STOCK_MOVEMENTS")
@Unique("UQ_stock_movement_source", ["sourceType", "sourceId"])
export class StockMovement {
  @PrimaryGeneratedColumn("uuid", { name: "stock_movement_id" })
  stockMovementId!: string;

  @Column({ name: "product_id", type: "uuid" })
  productId!: string;

  @ManyToOne(() => Product, { nullable: false })
  @JoinColumn({ name: "product_id" })
  product!: Product;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ name: "staff_id", type: "uuid" })
  staffId!: string;

  @Column({ type: "varchar", length: 16 })
  type!: StockMovementType;

  @Column({ type: "integer" })
  quantity!: number;

  @Column({ name: "source_type", type: "varchar", length: 32 })
  sourceType!: string;

  @Column({ name: "source_id", type: "uuid", nullable: true })
  sourceId!: string | null;

  @Column({ type: "text" })
  notes!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
