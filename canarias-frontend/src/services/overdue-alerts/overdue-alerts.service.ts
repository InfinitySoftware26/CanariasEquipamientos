import { useAuthStore } from "@/store/auth.store";
import { apiFetch } from "../apiFetch.service";

export interface OverdueInstallmentAlert {
  alertId: string;
  societyId: string;
  saleId: string;
  clientId: string;
  client?: { name?: string; surname?: string };
  firstInstallment: {
    installmentNumber: number;
    dueDate: string;
    remainingAmount: number | string;
  };
  secondInstallment: {
    installmentNumber: number;
    dueDate: string;
    remainingAmount: number | string;
  };
  status: "pending" | "attended";
  attendedAt: string | null;
  createdAt: string;
}

function authHeaders(json = false) {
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

async function errorMessage(response: Response) {
  const text = await response.text();
  if (!text) return "No se pudo completar la operación.";
  try {
    const body = JSON.parse(text) as { message?: string | string[] };
    return Array.isArray(body.message)
      ? body.message.join(", ")
      : (body.message ?? "No se pudo completar la operación.");
  } catch {
    return "No se pudo completar la operación.";
  }
}

export async function getOverdueAlerts(
  status?: "pending" | "attended",
): Promise<OverdueInstallmentAlert[]> {
  const query = status ? `?status=${status}` : "";
  const response = await apiFetch(`/overdue-alerts${query}`, {
    headers: authHeaders(),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  const data = await parse<
    OverdueInstallmentAlert[] | { data?: OverdueInstallmentAlert[] }
  >(response);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function attendOverdueAlert(alertId: string): Promise<void> {
  const response = await apiFetch(`/overdue-alerts/${alertId}/attend`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
}
