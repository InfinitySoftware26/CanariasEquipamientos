import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Client } from "../../clients/entities/client.entity";
import { Installment } from "../../installments/entities/installment.entity";
import { Sale } from "../../sales/entities/sale.entity";
import { OverdueAlertStatus } from "../enums/overdue-alert-status.enum";

@Entity("OVERDUE_INSTALLMENT_ALERTS")
export class OverdueInstallmentAlert {
  @PrimaryGeneratedColumn("uuid", { name: "alert_id" })
  alertId!: string;

  @Column({ name: "society_id", type: "uuid" })
  societyId!: string;

  @Column({ name: "sale_id", type: "uuid" })
  saleId!: string;

  @ManyToOne(() => Sale, { nullable: false })
  @JoinColumn({ name: "sale_id" })
  sale!: Sale;

  @Column({ name: "client_id", type: "uuid" })
  clientId!: string;

  @ManyToOne(() => Client, { nullable: false })
  @JoinColumn({ name: "client_id" })
  client!: Client;

  @Column({ name: "first_installment_id", type: "uuid" })
  firstInstallmentId!: string;

  @ManyToOne(() => Installment, { nullable: false })
  @JoinColumn({ name: "first_installment_id" })
  firstInstallment!: Installment;

  @Column({ name: "second_installment_id", type: "uuid" })
  secondInstallmentId!: string;

  @ManyToOne(() => Installment, { nullable: false })
  @JoinColumn({ name: "second_installment_id" })
  secondInstallment!: Installment;

  @Column({
    type: "varchar",
    length: 16,
    default: OverdueAlertStatus.PENDING,
  })
  status!: OverdueAlertStatus;

  @Column({ name: "attended_by", type: "uuid", nullable: true })
  attendedBy!: string | null;

  @Column({ name: "attended_at", type: "timestamptz", nullable: true })
  attendedAt!: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}
