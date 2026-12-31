import { useAuthStore } from "@/store/auth.store";
import { apiFetch } from "../apiFetch.service";
import { Supplier, SupplierPayload } from "@/types/suppliers/supplier.types";

function authHeaders(json = false) {
  const token = useAuthStore.getState().accessToken;
  if (!token) throw new Error("No hay sesión activa.");

  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function getError(response: Response, fallback: string) {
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

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json();
  return (body?.data ?? body) as T;
}

export async function getSuppliers(activeOnly = false): Promise<Supplier[]> {
  const query = activeOnly ? "?activeOnly=true" : "";
  const response = await apiFetch(`/suppliers${query}`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(await getError(response, "No se pudieron cargar los proveedores."));
  }

  const result = await parseResponse<Supplier[] | { data?: Supplier[] }>(response);
  return Array.isArray(result) ? result : (result.data ?? []);
}

export async function getSupplier(supplierId: string): Promise<Supplier> {
  const response = await apiFetch(`/suppliers/${supplierId}`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(await getError(response, "No se pudo cargar el proveedor."));
  }
  return parseResponse<Supplier>(response);
}

export async function createSupplier(payload: SupplierPayload): Promise<Supplier> {
  const response = await apiFetch("/suppliers", {
    method: "POST",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await getError(response, "No se pudo crear el proveedor."));
  }
  return parseResponse<Supplier>(response);
}

export async function updateSupplier(
  supplierId: string,
  payload: Partial<SupplierPayload>,
): Promise<void> {
  const response = await apiFetch(`/suppliers/${supplierId}`, {
    method: "PATCH",
    headers: authHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await getError(response, "No se pudo actualizar el proveedor."));
  }
}

export async function deactivateSupplier(supplierId: string): Promise<void> {
  const response = await apiFetch(`/suppliers/${supplierId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(await getError(response, "No se pudo desactivar el proveedor."));
  }
}
