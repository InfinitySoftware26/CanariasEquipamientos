export type CashMovementType = "income" | "expense" | "transfer";

export interface CashMovement {
  movementId: string;
  cashboxId: string;
  societyId: string;
  accountId: string;
  destinationAccountId: string | null;
  staffId: string;
  type: CashMovementType;
  amount: number | string;
  concept: string;
  relatedPaymentId: string | null;
  relatedSupplierPaymentId: string | null;
  relatedClosureId: string | null;
  createdAt: string;
}

export interface CashMovementFilters {
  cashboxId?: string;
  from?: string;
  to?: string;
}
