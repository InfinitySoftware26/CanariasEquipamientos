export interface Supplier {
  supplierId: string;
  name: string;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  active: boolean;
}

export interface SupplierPayload {
  name: string;
  taxId?: string;
  phone?: string;
  email?: string;
  address?: string;
}
