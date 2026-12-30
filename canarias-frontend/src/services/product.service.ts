import { useAuthStore } from "@/store/auth.store";
import { Supplier } from "@/types/suppliers/supplier.types";
import { Product } from "@/types/products/product.types";
import { getSuppliers } from "@/services/suppliers/suppliers.service";
import { apiFetch } from "./apiFetch.service";

export interface ProductRecord {
  productId: string;
  name: string;
  brand: string;
  model: string;
  description: string | null;
  price: number;
  costPrice: number | null;
  supplierId: string | null;
  isReturned: boolean;
  status: "active" | "inactive";
}

export interface ProductPayload {
  name: string;
  brand: string;
  model: string;
  description?: string;
  price: number;
  costPrice?: number;
  supplierId?: string | null;
  isReturned?: boolean;
}

export interface ProductPriceHistoryRecord {
  historyId: string;
  previousPrice: number;
  newPrice: number;
  changedBy: string;
  changeType: "individual" | "bulk";
  createdAt: string;
}

export interface BulkIncreasePricesPayload {
  percentage: number;
  productIds: string[];
  includeReturned: boolean;
}

export interface BulkIncreasePricesResult {
  updatedCount: number;
}

export interface ProductSalesHistoryItem {
  saleId: string;
  saleDate: string;
  clientName: string | null;
  sellerName: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface ProductSalesHistoryResult {
  items: ProductSalesHistoryItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ProductStatistics {
  productId: string;
  unitsSold: number;
  salesCount: number;
  totalSalesAmount: number;
}

export interface TopSellingProduct extends ProductStatistics {
  name: string;
  brand: string;
  model: string;
}

export interface ProductSalesFilters {
  from?: string;
  to?: string;
}

export type { Supplier };
export { getSuppliers };

function authHeaders(json = false): HeadersInit {
  const token = useAuthStore.getState().accessToken;
  if (!token) {
    throw new Error("No hay token de autenticación");
  }

  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function getErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const text = await response.text();
  if (!text) return fallback;

  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object" && "message" in body) {
      const message = body.message;
      if (typeof message === "string") return message;
      if (
        Array.isArray(message) &&
        message.every((item) => typeof item === "string")
      ) {
        return message.join(", ");
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  return (body?.data ?? body) as T;
}

export async function getProducts(): Promise<ProductRecord[]> {
  const response = await apiFetch("/products", { headers: authHeaders() });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "Error obteniendo productos."),
    );
  }

  const data = await parseResponse<ProductRecord[] | { data?: ProductRecord[] }>(
    response,
  );
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function getProduct(productId: string): Promise<Product> {
  const response = await apiFetch(`/products/${productId}`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "No se pudo cargar el producto."),
    );
  }
  return parseResponse<Product>(response);
}

export async function createProduct(
  payload: ProductPayload,
): Promise<ProductRecord> {
  const response = await apiFetch("/products", {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "No se pudo crear el producto."),
    );
  }
  return parseResponse<ProductRecord>(response);
}

export async function updateProduct(
  productId: string,
  payload: Partial<ProductPayload>,
): Promise<ProductRecord> {
  const response = await apiFetch(`/products/${productId}`, {
    method: "PATCH",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "No se pudo actualizar el producto."),
    );
  }
  return parseResponse<ProductRecord>(response);
}

export async function deactivateProduct(productId: string): Promise<void> {
  const response = await apiFetch(`/products/${productId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "No se pudo desactivar el producto."),
    );
  }
}

export async function getProductPriceHistory(
  productId: string,
): Promise<ProductPriceHistoryRecord[]> {
  const response = await apiFetch(`/products/${productId}/price-history`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(
        response,
        "No se pudo cargar el historial de precios.",
      ),
    );
  }
  return parseResponse<ProductPriceHistoryRecord[]>(response);
}

export async function bulkIncreasePrices(
  payload: BulkIncreasePricesPayload,
): Promise<BulkIncreasePricesResult> {
  const response = await apiFetch("/products/prices/bulk-increase", {
    method: "PATCH",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(
        response,
        "No se pudieron actualizar los precios.",
      ),
    );
  }
  return parseResponse<BulkIncreasePricesResult>(response);
}

function salesQuery(filters: ProductSalesFilters): string {
  const query = new URLSearchParams();
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  return query.toString();
}

export async function getProductSalesHistory(
  productId: string,
  filters: ProductSalesFilters & { page?: number; limit?: number } = {},
): Promise<ProductSalesHistoryResult> {
  const query = new URLSearchParams(salesQuery(filters));
  if (filters.page) query.set("page", String(filters.page));
  if (filters.limit) query.set("limit", String(filters.limit));
  const response = await apiFetch(
    `/products/${productId}/sales-history?${query.toString()}`,
    { headers: authHeaders() },
  );
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(
        response,
        "No se pudo cargar el historial de ventas.",
      ),
    );
  }
  return parseResponse<ProductSalesHistoryResult>(response);
}

export async function getProductStatistics(
  productId: string,
  filters: ProductSalesFilters = {},
): Promise<ProductStatistics> {
  const response = await apiFetch(
    `/products/${productId}/statistics?${salesQuery(filters)}`,
    { headers: authHeaders() },
  );
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "No se pudieron cargar las estadísticas."),
    );
  }
  return parseResponse<ProductStatistics>(response);
}

export async function getTopSellingProducts(
  filters: ProductSalesFilters & {
    limit?: number;
    includeReturned?: boolean;
  } = {},
): Promise<TopSellingProduct[]> {
  const query = new URLSearchParams(salesQuery(filters));
  query.set("limit", String(filters.limit ?? 10));
  query.set("includeReturned", String(filters.includeReturned ?? false));
  const response = await apiFetch(
    `/products/statistics/top-selling?${query.toString()}`,
    { headers: authHeaders() },
  );
  if (!response.ok) {
    throw new Error(
      await getErrorMessage(
        response,
        "No se pudo cargar el ranking de productos.",
      ),
    );
  }
  return parseResponse<TopSellingProduct[]>(response);
}
