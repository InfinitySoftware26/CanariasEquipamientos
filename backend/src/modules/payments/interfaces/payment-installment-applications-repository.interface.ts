import { PaymentInstallmentApplication } from '../entities/payment-installment-application.entity';
import { EntityManager } from 'typeorm';

export interface IPaymentInstallmentApplicationsRepository {
  create(
    data: Partial<PaymentInstallmentApplication>,
    manager?: EntityManager,
  ): Promise<PaymentInstallmentApplication>;
  findByPayment(
    paymentId: string,
    manager?: EntityManager,
  ): Promise<PaymentInstallmentApplication[]>;
  findByInstallment(installmentId: string): Promise<PaymentInstallmentApplication[]>;
  sumByPayment(paymentId: string, manager?: EntityManager): Promise<number>;
}

export const PAYMENT_INSTALLMENT_APPLICATIONS_REPOSITORY = 'IPaymentInstallmentApplicationsRepository';
