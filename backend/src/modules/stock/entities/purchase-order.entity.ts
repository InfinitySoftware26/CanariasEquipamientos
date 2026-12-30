import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Staff } from "../../staff/entities/staff.entity";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { PurchaseOrderItem } from "./purchase-order-item.entity";

export enum PurchaseOrderStatus {
  OPEN = "open",
  RECEIVED = "received",
  CANCELLED = "cancelled",
}

@Entity("STOCK_PURCHASE_ORDERS")
export class PurchaseOrder {
  @PrimaryGeneratedColumn("uuid", { name: "purchase_order_id" })
  purchaseOrderId!: string;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ name: "supplier_id", type: "uuid" })
  supplierId!: string;

  @ManyToOne(() => Supplier, { nullable: false })
  @JoinColumn({ name: "supplier_id" })
  supplier!: Supplier;

  @Column({ name: "created_by", type: "uuid" })
  createdBy!: string;

  @ManyToOne(() => Staff, { nullable: false })
  @JoinColumn({ name: "created_by" })
  creator!: Staff;

  @Column({ type: "varchar", length: 16, default: PurchaseOrderStatus.OPEN })
  status!: PurchaseOrderStatus;

  @Column({ type: "text", nullable: true })
  notes!: string | null;

  @OneToMany(() => PurchaseOrderItem, (item) => item.purchaseOrder)
  items!: PurchaseOrderItem[];

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
