import { apiFetch } from "../apiFetch.service";
import { useAuthStore } from "@/store/auth.store";
import {
  CashMovement,
  CashMovementFilters,
  CashMovementType,
} from "@/types/cash-movements/cash-movement.types";

function headers(json = false) {
  const token = useAuthStore.getState().accessToken;
  if (!token) throw new Error("No hay sesión activa.");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  return (body?.data ?? body) as T;
}

async function errorMessage(response: Response, fallback: string) {
  const text = await response.text();
  if (!text) return fallback;
  try {
    const body = JSON.parse(text);
    return Array.isArray(body.message)
      ? body.message.join(", ")
      : (body.message ?? fallback);
  } catch {
    return fallback;
  }
}

export async function getCashMovements(
  filters: CashMovementFilters = {},
): Promise<CashMovement[]> {
  const query = new URLSearchParams();
  if (filters.cashboxId) query.set("cashboxId", filters.cashboxId);
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const response = await apiFetch(`/cash-movements${suffix}`, {
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudieron cargar los movimientos."));
  }
  const data = await parse<CashMovement[] | { data?: CashMovement[] }>(response);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function createCashMovement(payload: {
  cashboxId: string;
  accountId: string;
  type: Exclude<CashMovementType, "transfer">;
  amount: number;
  concept: string;
}): Promise<CashMovement> {
  const response = await apiFetch("/cash-movements", {
    method: "POST",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo registrar el movimiento."));
  }
  return parse<CashMovement>(response);
}

export async function createCashTransfer(payload: {
  cashboxId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
  concept: string;
  idempotencyKey: string;
}): Promise<CashMovement> {
  const response = await apiFetch("/cash-movements/transfer", {
    method: "POST",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo registrar la transferencia."));
  }
  return parse<CashMovement>(response);
}
