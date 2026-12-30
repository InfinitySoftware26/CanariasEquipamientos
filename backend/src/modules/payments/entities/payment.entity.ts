import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { PaymentMethod } from '../../../common/enums/payment-method.enum';

@Entity('PAYMENTS')
export class Payment {
  @PrimaryGeneratedColumn('uuid', { name: 'payment_id' })
  paymentId!: string;

  @Column({ name: 'society_id', type: 'uuid' })
  societyId!: string;

  @Column({ name: 'client_id', type: 'uuid' })
  clientId!: string;

  @Column({ name: 'sale_id', type: 'uuid' })
  saleId!: string;

  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'route_sheet_item_id', type: 'uuid', nullable: true })
  routeSheetItemId!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({
    name: 'transfer_surcharge',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  transferSurcharge!: number;

  @Column({
    name: 'total_received',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalReceived!: number;

  @Column({ name: 'transfer_surcharge_applied', default: false })
  transferSurchargeApplied!: boolean;

  @Column({ type: 'enum', enum: PaymentMethod, default: PaymentMethod.CASH })
  method!: PaymentMethod;

  @Column({ name: 'payment_date', type: 'timestamptz' })
  paymentDate!: Date;

  @Column({ nullable: true })
  notes!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
