import { apiFetch } from "../apiFetch.service";
import { useAuthStore } from "@/store/auth.store";
import { CreateReceiptPayload, Receipt } from "@/types/receipts/receipt.types";

function headers(json = false) {
  const token = useAuthStore.getState().accessToken;
  if (!token) throw new Error("No hay sesión activa.");
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function parse<T>(response: Response): Promise<T> {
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

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function getReceipts(): Promise<Receipt[]> {
  const response = await apiFetch("/receipts", { headers: headers() });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudieron cargar los recibos."));
  }
  const data = await parse<Receipt[] | { data?: Receipt[] }>(response);
  return Array.isArray(data) ? data : (data.data ?? []);
}

export async function createReceipt(
  payload: CreateReceiptPayload,
): Promise<Receipt> {
  const response = await apiFetch("/receipts", {
    method: "POST",
    headers: headers(true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo emitir el recibo."));
  }
  return parse<Receipt>(response);
}

export async function downloadReceiptPdf(receipt: Receipt): Promise<void> {
  const response = await apiFetch(`/receipts/${receipt.receiptId}/pdf`, {
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo descargar el recibo."));
  }
  downloadBlob(await response.blob(), `recibo-${receipt.receiptNumber}.pdf`);
}
