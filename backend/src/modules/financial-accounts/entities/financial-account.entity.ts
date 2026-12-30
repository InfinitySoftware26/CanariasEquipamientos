import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { FinancialAccountType } from "../enums/financial-account-type.enum";

@Entity("FINANCIAL_ACCOUNTS")
export class FinancialAccount {
  @PrimaryGeneratedColumn("uuid", { name: "account_id" })
  accountId!: string;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column()
  name!: string;

  @Column({ type: "varchar", length: 20 })
  type!: FinancialAccountType;

  @Column({ name: "initial_balance", type: "decimal", precision: 12, scale: 2, default: 0 })
  initialBalance!: number;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
