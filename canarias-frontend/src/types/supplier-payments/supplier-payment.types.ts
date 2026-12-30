import { PaymentMethod } from "@/types/payments/payment.types";

export interface SupplierPayment {
  supplierPaymentId: string;
  supplierId: string;
  societyId: string;
  staffId: string;
  accountId: string;
  amount: number | string;
  method: PaymentMethod;
  paymentDate: string;
  notes: string | null;
}

export interface SupplierPaymentPayload {
  supplierId: string;
  accountId: string;
  idempotencyKey: string;
  amount: number;
  method: PaymentMethod;
  notes?: string;
}
