"use client";

import { ChangeEvent, ClipboardEvent, FormEvent, useEffect, useState } from "react";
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
import { createProduct, getSuppliers } from "@/services/product.service";
import { CreateProductPayload, PRODUCT_CATEGORIES } from "@/types/products/product.types";
import { Supplier } from "@/types/suppliers/supplier.types";
import { formatMoneyInput, parseMoneyInput } from "@/utils/preload-sale/formatMoneyInput";

function formatPriceInput(value: string) {
  const [integer, decimals] = value.split(".");
  const formattedInteger = formatMoneyInput(integer).replace(/^\$ /, "");
  return `${integer.startsWith("-") ? "-" : ""}${formattedInteger}${decimals === undefined ? "" : `,${decimals}`}`;
}

function parsePriceInput(value: string) {
  const ungrouped = value.replace(/\./g, "");
  if (!/^-?\d*(,\d*)?$/.test(ungrouped)) return null;

  const [integer, decimals] = ungrouped.split(",");
  return `${integer.startsWith("-") ? "-" : ""}${parseMoneyInput(integer)}${decimals === undefined ? "" : `.${decimals}`}`;
}

export default function NewProductPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierLoading, setSupplierLoading] = useState(true);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getSuppliers(true)
      .then((items) => {
        if (active) setSuppliers(items.filter((supplier) => supplier.active));
      })
      .catch((err: unknown) => {
        if (active) setSupplierError(err instanceof Error ? err.message : "No se pudieron cargar los proveedores.");
      })
      .finally(() => {
        if (active) setSupplierLoading(false);
      });
    return () => { active = false; };
  }, []);

  function handlePriceChange(event: ChangeEvent<HTMLInputElement>, setValue: (value: string) => void) {
    let value = event.target.value;
    const nativeEvent = event.nativeEvent;
    const cursor = event.target.selectionStart;
    if ("inputType" in nativeEvent && nativeEvent.inputType === "insertText" &&
      "data" in nativeEvent && nativeEvent.data === "." && cursor !== null) {
      value = `${value.slice(0, cursor - 1)},${value.slice(cursor)}`;
    }
    const parsed = parsePriceInput(value);
    if (parsed !== null) setValue(parsed);
  }

  function handlePricePaste(event: ClipboardEvent<HTMLInputElement>, setValue: (value: string) => void) {
    event.preventDefault();
    let pasted = event.clipboardData.getData("text").trim();
    const grouped = /^-?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/.test(pasted);
    if (!grouped && !/^-?\d*(?:[,.]\d*)?$/.test(pasted)) {
      setError("Ingresá un precio válido; usá coma para los decimales.");
      return;
    }
    if (!grouped) pasted = pasted.replace(".", ",");

    const input = event.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? start;
    const parsed = parsePriceInput(input.value.slice(0, start) + pasted + input.value.slice(end));
    if (parsed === null) {
      setError("Ingresá un precio válido; usá coma para los decimales.");
      return;
    }
    setValue(parsed);
  }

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
      ...(supplierId ? { supplierId } : {}),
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
        <FormField label="Proveedor (opcional)">
          <Select value={supplierId} onValueChange={setSupplierId} disabled={supplierLoading || !!supplierError}>
            <SelectTrigger aria-label="Proveedor" className={inputClass}>
              <SelectValue placeholder={supplierLoading ? "Cargando proveedores..." : "Seleccioná un proveedor"} />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((supplier) => (
                <SelectItem key={supplier.supplierId} value={supplier.supplierId}>{supplier.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {supplierId && (
            <button type="button" onClick={() => setSupplierId("")} className="text-sm text-white/60 hover:text-[#F5A300]">
              Quitar proveedor
            </button>
          )}
          {supplierError && <p role="alert" className="text-sm text-red-300">{supplierError}</p>}
        </FormField>
        <FormField label="Precio de venta">
          <Input aria-label="Precio de venta" type="text" inputMode="decimal" placeholder="Ej.: 1.500,50" required value={formatPriceInput(price)} onChange={(event) => handlePriceChange(event, setPrice)} onPaste={(event) => handlePricePaste(event, setPrice)} className={inputClass} />
        </FormField>
        <FormField label="Costo de compra (opcional)">
          <Input aria-label="Costo de compra" type="text" inputMode="decimal" placeholder="Ej.: 1.500,50" value={formatPriceInput(costPrice)} onChange={(event) => handlePriceChange(event, setCostPrice)} onPaste={(event) => handlePricePaste(event, setCostPrice)} className={inputClass} />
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
