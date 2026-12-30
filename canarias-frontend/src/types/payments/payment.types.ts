export type PaymentMethod =
  | "cash"
  | "transfer"
  | "card"
  | "check"
  | "mixed";

export interface Payment {
  paymentId: string;

  societyId: string;

  clientId: string;

  saleId: string;

  staffId: string;

  routeSheetItemId?: string | null;

  amount: number;

  transferSurcharge: number;

  totalReceived: number;

  transferSurchargeApplied: boolean;

  method: PaymentMethod;

  paymentDate: string;

  notes?: string;

  createdAt: string;

  updatedAt: string;
}

export interface CreatePaymentPayload {
  saleId: string;

  clientId: string;

  amount: number;

  method: PaymentMethod;

  applyTransferSurcharge?: boolean;

  installmentId?: string;

  notes?: string;
}

export interface PaymentApplication {
  installmentId: string;

  installmentNumber: number;

  amountApplied: number;
}

export interface ApplyPaymentPayload {
  applications: {
    installmentId: string;
    amount: number;
  }[];
}

export interface PaymentFilters {
  saleId?: string;
  clientId?: string;
  staffId?: string;
  from?: string;
  to?: string;
}

export interface PaymentStats {
  totalPayments: number;
  totalCollected: number;
  cashPayments: number;
  transferPayments: number;
}
