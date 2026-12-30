export interface Receipt {
  receiptId: string;
  societyId: string;
  receiptNumber: number;
  paymentId: string | null;
  supplierPaymentId: string | null;
  accountId: string | null;
  accountName: string | null;
  amount: number | string;
  issuedAt: string;
}

export interface CreateReceiptPayload {
  paymentId?: string;
  supplierPaymentId?: string;
  amount: number;
}
