import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity("PRODUCT_PRICE_HISTORY")
export class ProductPriceHistory {
  @PrimaryGeneratedColumn("uuid", { name: "history_id" })
  historyId!: string;

  @Column({ name: "product_id", type: "uuid" })
  productId!: string;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ name: "changed_by", type: "uuid" })
  changedBy!: string;

  @Column({ name: "previous_price", type: "decimal", precision: 12, scale: 2 })
  previousPrice!: number;

  @Column({ name: "new_price", type: "decimal", precision: 12, scale: 2 })
  newPrice!: number;

  @Column({ name: "change_type", type: "varchar", length: 20 })
  changeType!: "individual" | "bulk";

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
