export type CashboxStatus = "open" | "closed";

export interface Cashbox {
  cashboxId: string;
  societyId: string;
  staffId: string;
  openingDate: string;
  openingBalance: number | string;
  closingBalance: number | string | null;
  status: CashboxStatus;
  closedAt: string | null;
  notes: string | null;
}

export interface CashboxBalance {
  openingBalance: number;
  systemBalance: number;
  declaredClosingBalance: number | null;
}
