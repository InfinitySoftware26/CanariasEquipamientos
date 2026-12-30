import { useAuthStore } from "@/store/auth.store";
import { CreateSalePayload } from "@/types/sales/createSale.type";
import { apiFetch } from "./apiFetch.service";
import { Sale } from "@/types/sales/sale.type";
import { SaleValidation } from "@/types/sales/saleValidation.type";

export async function createSale(data: CreateSalePayload) {
  const token = useAuthStore.getState().accessToken;
  const res = await apiFetch("/sales", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json();
    console.error("SALE ERROR:", error);
    throw new Error(JSON.stringify(error));
  }

  return res.json();
}

export async function getMySales() {
  const token = useAuthStore.getState().accessToken;

  console.log("🧠 TOKEN EXISTS?", !!token);

  if (!token) {
    console.warn("❌ NO TOKEN - abortando request");
    throw new Error("NO_TOKEN");
  }

  const res = await apiFetch("/sales/my", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  console.log("📡 /sales/my STATUS:", res.status);
  console.log("📡 /sales/my OK?:", res.ok);

  const json = await res.json();

  console.log("📦 /sales/my RESPONSE RAW:", json);

  if (!res.ok) {
    console.error("💥 BACKEND ERROR DETAIL:", json);
    throw new Error(`Error obteniendo ventas (${res.status})`);
  }

  return Array.isArray(json) ? json : (json.data ?? []);
}

export async function getSaleById(id: string) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  console.log("STATUS:", res.status);

  const json = await res.json();

  // console.log("SALE DETAIL:", JSON.stringify(data, null, 2));

  if (!res.ok) {
    throw new Error(`Error obteniendo venta (${res.status})`);
  }

  return json.data ?? json;
}

export async function getSales(): Promise<Sale[]> {
  const token = useAuthStore.getState().accessToken;

  if (!token) {
    throw new Error("NO_TOKEN");
  }

  const res = await apiFetch("/sales", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Error obteniendo ventas (${res.status})`);
  }

  const json = await res.json();

  console.log("ALL SALES:", json);

  return Array.isArray(json) ? json : (json.data ?? []);
}

export async function getPendingSales() {
  const token = useAuthStore.getState().accessToken;
  const res = await apiFetch("/sales/pending", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("Error obteniendo ventas pendientes");
  }

  const json = await res.json();

  return Array.isArray(json) ? json : (json.data ?? []);
}

export async function adminValidateSale(
  saleId: string,
  status: "approved" | "rejected",
  observations?: string,
) {
  const token = useAuthStore.getState().accessToken;
  const res = await apiFetch(`/sales/${saleId}/admin-validate`, {
    method: "PATCH",
    body: JSON.stringify({
      status,
      observations,
    }),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Error validando venta");
  }
  const text = await res.text();

  return text ? JSON.parse(text) : null;
}

export async function assignCollector(saleId: string, collectorId: string) {
  const token = useAuthStore.getState().accessToken;
  const res = await apiFetch(`/sales/${saleId}/assign-collector`, {
    method: "PATCH",
    body: JSON.stringify({ collectorId }),
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("Error asignando collector");
  }

  return true;
}

export async function deliverSale(
  id: string,
  documents: {
    productDelivered: true;
    dniCopyReceived?: boolean;
    contractReceived?: boolean;
    utilityBillReceived?: boolean;
  },
) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${id}/deliver`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(documents),
  });

  if (!res.ok) {
    throw new Error("No se pudo marcar la venta como entregada");
  }
}

export async function closeSale(saleId: string, deliveryDate?: string) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${saleId}/close`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      deliveryDate,
    }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "No se pudo cerrar la venta");
  }

  return true;
}

export async function getSaleHistory(saleId: string) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${saleId}/history`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("No se pudo obtener el historial");
  }

  const json = await res.json();

  return Array.isArray(json) ? json : (json.data ?? []);
}

export async function getSaleValidations(
  saleId: string,
): Promise<SaleValidation[]> {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${saleId}/validations`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("No se pudieron obtener las validaciones");
  }

  const json = await res.json();

  return Array.isArray(json) ? json : (json.data ?? []);
}

export async function validateEnvironmentalVisit(
  saleId: string,
  status: "approved" | "rejected",
) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${saleId}/env-validate`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      status,
    }),
  });

  if (!res.ok) {
    const error = await res.json();

    throw new Error(error.message || "Error validando visita ambiental");
  }

  const text = await res.text();

  return text ? JSON.parse(text) : null;
}

export async function updateSaleObservation(
  saleId: string,
  observation: string,
) {
  const token = useAuthStore.getState().accessToken;
  const res = await apiFetch(`/sales/${saleId}/observation`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      observation,
    }),
  });

  if (!res.ok) {
    throw new Error("No se pudo actualizar la observación");
  }
}

export async function scheduleDeliveryDate(
  saleId: string,
  deliveryDate: string,
) {
  const token = useAuthStore.getState().accessToken;

  const res = await apiFetch(`/sales/${saleId}/schedule-delivery`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      deliveryDate,
    }),
  });

  if (!res.ok) {
    throw new Error("No se pudo coordinar la entrega");
  }

  return true;
}
