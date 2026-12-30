import { useAuthStore } from "@/store/auth.store";
import { apiFetch } from "../apiFetch.service";

export interface StockBalance {
  productId: string;
  name: string;
  brand: string;
  model: string;
  status: string;
  isReturned: boolean;
  quantity: number;
}

export interface StockRequirement {
  stockRequirementId: string;
  saleId: string;
  productId: string;
  product: Pick<StockBalance, "name" | "brand" | "model">;
  requestedQuantity: number;
  orderedQuantity: number;
  reservedQuantity: number;
  receivedQuantity: number;
  quantityToOrder: number;
  status: "pending" | "ordered" | "ready" | "fulfilled" | "cancelled";
}

export interface StockPurchaseOrder {
  purchaseOrderId: string;
  supplierId: string;
  status: "open" | "received" | "cancelled";
  notes: string | null;
  createdAt: string;
  supplier?: { name: string };
  items: {
    purchaseOrderItemId: string;
    productId: string;
    quantity: number;
    product?: { name: string; brand: string; model: string };
  }[];
}

export interface StockMovement {
  stockMovementId: string;
  productId: string;
  product?: { name: string; brand: string; model: string };
  type: "income" | "expense" | "adjustment";
  quantity: number;
  sourceType: string;
  notes: string;
  createdAt: string;
}

export interface CreateStockMovementPayload {
  productId: string;
  type: "income" | "expense";
  quantity: number;
  notes: string;
}

export interface CreateStockPurchaseOrderPayload {
  supplierId: string;
  notes?: string;
  items: {
    productId: string;
    stockRequirementId?: string;
    quantity: number;
  }[];
}

function authHeaders(json = false) {
  const token = useAuthStore.getState().accessToken;
  if (!token) throw new Error("No hay token de autenticación");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  return (body?.data ?? body) as T;
}

async function request<T>(
  path: string,
  fallback: string,
  init?: RequestInit,
): Promise<T> {
  const response = await apiFetch(path, init);
  if (!response.ok) {
    const text = await response.text();
    let message = fallback;
    if (text) {
      try {
        const body = JSON.parse(text) as { message?: string | string[] };
        message = Array.isArray(body.message)
          ? body.message.join(", ")
          : (body.message ?? fallback);
      } catch {
        message = fallback;
      }
    }
    throw new Error(message);
  }
  return parseResponse<T>(response);
}

export function getStockBalances() {
  return request<StockBalance[]>(
    "/stock/balances",
    "No se pudo cargar el inventario.",
    { headers: authHeaders() },
  );
}

export function getStockRequirements() {
  return request<StockRequirement[]>(
    "/stock/requirements",
    "No se pudieron cargar las necesidades de abastecimiento.",
    { headers: authHeaders() },
  );
}

export function getStockMovements() {
  return request<StockMovement[]>(
    "/stock/movements",
    "No se pudieron cargar los movimientos de stock.",
    { headers: authHeaders() },
  );
}

export function getStockPurchaseOrders() {
  return request<StockPurchaseOrder[]>(
    "/stock/purchase-orders",
    "No se pudieron cargar los pedidos de compra.",
    { headers: authHeaders() },
  );
}

export function createStockMovement(payload: CreateStockMovementPayload) {
  return request<StockMovement>(
    "/stock/movements",
    "No se pudo registrar el movimiento.",
    {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(payload),
    },
  );
}

export function createRecoveredStockMovement(
  payload: CreateStockMovementPayload,
) {
  return request<StockMovement>(
    "/stock/recovered-products",
    "No se pudo registrar el reingreso.",
    {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(payload),
    },
  );
}

export function createStockPurchaseOrder(
  payload: CreateStockPurchaseOrderPayload,
) {
  return request<StockPurchaseOrder>(
    "/stock/purchase-orders",
    "No se pudo crear el pedido de compra.",
    {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(payload),
    },
  );
}

export function receiveStockPurchaseOrder(purchaseOrderId: string) {
  return request<void>(
    `/stock/purchase-orders/${purchaseOrderId}/receive`,
    "No se pudo registrar la recepción.",
    { method: "POST", headers: authHeaders() },
  );
}

export function cancelStockPurchaseOrder(purchaseOrderId: string) {
  return request<void>(
    `/stock/purchase-orders/${purchaseOrderId}/cancel`,
    "No se pudo cancelar el pedido.",
    { method: "POST", headers: authHeaders() },
  );
}
