import { useAuthStore } from "@/store/auth.store";
import { PaymentMethod } from "@/types/payments/payment.types";
import { apiFetch } from "../apiFetch.service";

export type FinancialAccountType = "cash" | "bank" | "digital" | "fund";

export interface FinancialAccount {
  accountId: string;
  societyId: string;
  name: string;
  type: FinancialAccountType;
  initialBalance: number | string;
  isActive: boolean;
  balance: number;
}

export interface FinancialAccountSummary {
  accounts: FinancialAccount[];
  totalBalance: number;
}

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

async function readError(response: Response, fallback: string) {
  const text = await response.text();
  if (!text) return fallback;
  try {
    const body = JSON.parse(text) as { message?: string | string[] };
    return Array.isArray(body.message)
      ? body.message.join(", ")
      : (body.message ?? fallback);
  } catch {
    return fallback;
  }
}

async function request<T>(path: string, init: RequestInit, fallback: string) {
  const response = await apiFetch(path, init);
  if (!response.ok) throw new Error(await readError(response, fallback));
  return parse<T>(response);
}

export function getFinancialAccounts(options: {
  activeOnly?: boolean;
  method?: PaymentMethod;
} = {}) {
  const query = new URLSearchParams();
  if (options.activeOnly) query.set("activeOnly", "true");
  if (options.method) query.set("method", options.method);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request<FinancialAccount[]>(
    `/financial-accounts${suffix}`,
    { headers: headers() },
    "No se pudieron cargar las cuentas financieras.",
  );
}

export function getFinancialAccountSummary() {
  return request<FinancialAccountSummary>(
    "/financial-accounts/summary",
    { headers: headers() },
    "No se pudo cargar el resumen de caja.",
  );
}

export function createFinancialAccount(payload: {
  name: string;
  type: FinancialAccountType;
}) {
  return request<FinancialAccount>(
    "/financial-accounts",
    {
      method: "POST",
      headers: headers(true),
      body: JSON.stringify(payload),
    },
    "No se pudo crear la cuenta financiera.",
  );
}

export function updateFinancialAccount(
  accountId: string,
  isActive: boolean,
) {
  return request<void>(
    `/financial-accounts/${accountId}`,
    {
      method: "PATCH",
      headers: headers(true),
      body: JSON.stringify({ isActive }),
    },
    "No se pudo actualizar la cuenta financiera.",
  );
}

