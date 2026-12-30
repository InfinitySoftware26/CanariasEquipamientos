import { apiFetch } from "../apiFetch.service";
import { useAuthStore } from "@/store/auth.store";
import {
  SupplierPayment,
  SupplierPaymentPayload,
} from "@/types/supplier-payments/supplier-payment.types";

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

export async function getSupplierPayments(filters: {
  from?: string;
  to?: string;
} = {}): Promise<SupplierPayment[]> {
  const query = new URLSearchParams();
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  const response = await apiFetch(`/supplier-payments${suffix}`, {
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudieron cargar los pagos a proveedores."));
  }
  const data = await parse<SupplierPayment[] | { data?: SupplierPayment[] }>(response);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function createSupplierPayment(
  payload: SupplierPaymentPayload,
): Promise<SupplierPayment> {
  const response = await apiFetch("/supplier-payments", {
    method: "POST",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo registrar el pago."));
  }
  return parse<SupplierPayment>(response);
}
