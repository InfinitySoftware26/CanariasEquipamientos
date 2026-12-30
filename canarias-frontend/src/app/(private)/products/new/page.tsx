"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SaveButton } from "@/components/button/SaveButton";
import { FormField } from "@/components/ui/formField";
import { InfoDialog } from "@/components/ui/info-dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createProduct } from "@/services/product.service";
import { CreateProductPayload, PRODUCT_CATEGORIES } from "@/types/products/product.types";

export default function NewProductPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || createdId) return;
    if (!name.trim() || !brand.trim() || !model.trim()) {
      setError("Completá el nombre, la marca y el modelo.");
      return;
    }

    const numericPrice = Number(price);
    const numericCost = Number(costPrice);
    if (!price || !Number.isFinite(numericPrice) || numericPrice <= 0 ||
      (costPrice !== "" && (!Number.isFinite(numericCost) || numericCost <= 0))) {
      setError("Los precios ingresados deben ser números mayores que cero.");
      return;
    }

    const payload: CreateProductPayload = {
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      price: numericPrice,
      ...(category ? { category } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(costPrice !== "" ? { costPrice: numericCost } : {}),
    };

    try {
      setLoading(true);
      setError(null);
      const product = await createProduct(payload);
      setCreatedId(product.productId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el producto.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "h-11 border-white/10 bg-white/5 text-white";

  return (
    <section className="space-y-8">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
        <h1 className="text-3xl font-bold text-white">Nuevo producto</h1>
        <p className="mt-2 text-white/60">Ingresá los datos comerciales del producto.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-8">
        <FormField label="Nombre">
          <Input aria-label="Nombre" required value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
        </FormField>
        <FormField label="Marca">
          <Input aria-label="Marca" required value={brand} onChange={(event) => setBrand(event.target.value)} className={inputClass} />
        </FormField>
        <FormField label="Modelo">
          <Input aria-label="Modelo" required value={model} onChange={(event) => setModel(event.target.value)} className={inputClass} />
        </FormField>
        <FormField label="Categoría (opcional)">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger
              aria-label="Categoría"
              className={`${inputClass} rounded-lg px-2.5 text-base transition-colors hover:border-white/10 focus:border-white/10 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm`}
            >
              <SelectValue placeholder="Seleccioná una categoría" />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_CATEGORIES.map((option) => (
                <SelectItem key={option} value={option}>{option}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {category && (
            <button type="button" onClick={() => setCategory("")} className="text-sm text-white/60 hover:text-[#F5A300]">
              Quitar categoría
            </button>
          )}
        </FormField>
        <FormField label="Descripción (opcional)">
          <textarea aria-label="Descripción" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white" />
        </FormField>
        <FormField label="Precio de venta">
          <Input aria-label="Precio de venta" type="number" step="any" min="0" required value={price} onChange={(event) => setPrice(event.target.value)} className={inputClass} />
        </FormField>
        <FormField label="Costo de compra (opcional)">
          <Input aria-label="Costo de compra" type="number" step="any" min="0" value={costPrice} onChange={(event) => setCostPrice(event.target.value)} className={inputClass} />
        </FormField>
        {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-red-300">{error}</p>}
        <SaveButton type="submit" disabled={loading || !!createdId} className="w-full">
          {loading ? "Guardando..." : "Guardar producto"}
        </SaveButton>
      </form>
      <InfoDialog
        open={!!createdId}
        onOpenChange={(open) => {
          if (!open && createdId) router.replace(`/products/${createdId}`);
        }}
        title="Producto creado"
        description="El producto se creó correctamente."
      />
    </section>
  );
}
