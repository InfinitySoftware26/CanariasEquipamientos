export const PRODUCT_CATEGORIES = [
  "Electrodomésticos",
  "Muebles",
  "Tecnología",
  "Motos",
] as const;

export interface Product {
  productId: string;
  name: string;
  brand: string;
  model: string;
  category: string | null;
  description: string | null;
  price: number | string;
  costPrice: number | string | null;
  societyId: string;
  supplierId: string | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductPayload {
  name: string;
  brand: string;
  model: string;
  category?: string;
  description?: string;
  price: number;
  costPrice?: number;
  supplierId?: string | null;
}
