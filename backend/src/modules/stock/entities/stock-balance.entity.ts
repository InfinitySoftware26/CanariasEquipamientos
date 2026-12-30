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

@Entity("STOCK_BALANCES")
@Unique("UQ_stock_balance_product_society", ["productId", "societyId"])
export class StockBalance {
  @PrimaryGeneratedColumn("uuid", { name: "stock_balance_id" })
  stockBalanceId!: string;

  @Column({ name: "product_id", type: "uuid" })
  productId!: string;

  @ManyToOne(() => Product, { nullable: false })
  @JoinColumn({ name: "product_id" })
  product!: Product;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ type: "integer", default: 0 })
  quantity!: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
