import { apiFetch } from "../apiFetch.service";
import { useAuthStore } from "@/store/auth.store";
import { Cashbox, CashboxBalance } from "@/types/cashbox/cashbox.types";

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

export async function getCashboxes(): Promise<Cashbox[]> {
  const response = await apiFetch("/cashbox", { headers: headers() });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudieron cargar las cajas."));
  }
  const data = await parse<Cashbox[] | { data?: Cashbox[] }>(response);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function getCashboxBalance(
  cashboxId: string,
): Promise<CashboxBalance> {
  const response = await apiFetch(`/cashbox/${cashboxId}/balance`, {
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo consultar el saldo."));
  }
  return parse<CashboxBalance>(response);
}

export async function openCashbox(payload: { notes?: string } = {}): Promise<Cashbox> {
  const response = await apiFetch("/cashbox", {
    method: "POST",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo abrir la caja."));
  }
  return parse<Cashbox>(response);
}

export async function closeCashbox(
  cashboxId: string,
  payload: { closingBalance: number; notes?: string },
): Promise<void> {
  const response = await apiFetch(`/cashbox/${cashboxId}/close`, {
    method: "PATCH",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo cerrar la caja."));
  }
}
