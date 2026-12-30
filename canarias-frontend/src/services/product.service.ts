import { useAuthStore } from "@/store/auth.store";
import { apiFetch } from "./apiFetch.service";
import { CreateProductPayload, Product } from "@/types/products/product.types";

function authHeaders() {
  const token = useAuthStore.getState().accessToken;
  if (!token) {
    throw new Error("No hay token de autenticación");
  }
  return { Authorization: `Bearer ${token}` };
}

async function errorMessage(response: Response, fallback: string): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (body && typeof body === "object" && "message" in body) {
    const message = body.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
      return message.join(", ");
    }
  }
  return fallback;
}

export async function getProducts(): Promise<Product[]> {
  const response = await apiFetch("/products", { headers: authHeaders() });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudieron cargar los productos."));
  }
  const json: { data?: Product[] } = await response.json();
  if (!Array.isArray(json.data)) throw new Error("Respuesta de productos inválida.");
  return json.data;
}

export async function getProduct(id: string): Promise<Product> {
  const response = await apiFetch(`/products/${id}`, { headers: authHeaders() });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo cargar el producto."));
  }
  const json: { data: Product } = await response.json();
  return json.data;
}

export async function createProduct(payload: CreateProductPayload): Promise<Product> {
  const response = await apiFetch("/products", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo crear el producto."));
  }
  const json: { data: Product } = await response.json();
  return json.data;
}

export async function deactivateProduct(id: string): Promise<void> {
  const response = await apiFetch(`/products/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "No se pudo desactivar el producto."));
  }
}
