"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Search, X } from "lucide-react";

import {
  bulkIncreasePrices,
  createProduct,
  deactivateProduct,
  getProductSalesHistory,
  getProductStatistics,
  getProducts,
  getProductPriceHistory,
  getSuppliers,
  getTopSellingProducts,
  ProductPayload,
  ProductPriceHistoryRecord,
  ProductRecord,
  ProductSalesHistoryItem,
  ProductStatistics,
  TopSellingProduct,
  updateProduct,
} from "@/services/product.service";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";

interface ProductForm {
  name: string;
  brand: string;
  model: string;
  description: string;
  price: string;
  costPrice: string;
  supplierId: string;
  isReturned: boolean;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  brand: "",
  model: "",
  description: "",
  price: "",
  costPrice: "",
  supplierId: "",
  isReturned: false,
};
const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none placeholder:text-white/30 focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";

function formatCurrency(value: number | string | null | undefined) {
  return `$${Number(value ?? 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ProductsPage() {
  const activeRole = useAuthStore((state) => state.activeRole);
  const canManage = [
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
  ].includes(activeRole as StaffRole);
  const canBulkPrice = [
    StaffRole.ADMIN,
    StaffRole.SUPER_ADMIN,
  ].includes(activeRole as StaffRole);
  const canViewInsights = [
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
    StaffRole.SELLER,
  ].includes(activeRole as StaffRole);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [suppliers, setSuppliers] = useState<
    Awaited<ReturnType<typeof getSuppliers>>
  >([]);
  const [supplierError, setSupplierError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [success, setSuccess] = useState("");
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkPercentage, setBulkPercentage] = useState("10");
  const [includeReturned, setIncludeReturned] = useState(true);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [historyProduct, setHistoryProduct] = useState<ProductRecord | null>(null);
  const [priceHistory, setPriceHistory] = useState<ProductPriceHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [salesHistoryProduct, setSalesHistoryProduct] =
    useState<ProductRecord | null>(null);
  const [salesHistory, setSalesHistory] = useState<ProductSalesHistoryItem[]>([]);
  const [salesStatistics, setSalesStatistics] =
    useState<ProductStatistics | null>(null);
  const [salesHistoryPage, setSalesHistoryPage] = useState(1);
  const [salesHistoryTotal, setSalesHistoryTotal] = useState(0);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesFrom, setSalesFrom] = useState("");
  const [salesTo, setSalesTo] = useState("");
  const [rankingLimit, setRankingLimit] = useState(5);
  const [includeReturnedInRanking, setIncludeReturnedInRanking] =
    useState(false);
  const [topSelling, setTopSelling] = useState<TopSellingProduct[]>([]);
  const [topSellingLoading, setTopSellingLoading] = useState(false);
  const [topSellingError, setTopSellingError] = useState("");

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [productResult, supplierResult] = await Promise.allSettled([
        getProducts(),
        getSuppliers(),
      ]);
      if (productResult.status === "rejected") throw productResult.reason;
      setProducts(productResult.value);
      if (supplierResult.status === "fulfilled") {
        setSuppliers(supplierResult.value);
        setSupplierError("");
      } else {
        setSupplierError(
          supplierResult.reason instanceof Error
            ? supplierResult.reason.message
            : "No se pudieron cargar los proveedores.",
        );
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los productos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const loadTopSelling = useCallback(async () => {
    try {
      setTopSellingLoading(true);
      setTopSellingError("");
      setTopSelling(
        await getTopSellingProducts({
          from: salesFrom || undefined,
          to: salesTo || undefined,
          limit: rankingLimit,
          includeReturned: includeReturnedInRanking,
        }),
      );
    } catch (loadError) {
      setTopSellingError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar el ranking de productos.",
      );
    } finally {
      setTopSellingLoading(false);
    }
  }, [includeReturnedInRanking, rankingLimit, salesFrom, salesTo]);

  useEffect(() => {
    if (canViewInsights) void loadTopSelling();
  }, [canViewInsights, loadTopSelling]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [
        product.name,
        product.brand,
        product.model,
      ].some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [products, search]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function startEdit(product: ProductRecord) {
    setEditing(product);
    setForm({
      name: product.name,
      brand: product.brand,
      model: product.model,
      description: product.description ?? "",
      price: String(product.price),
      costPrice: product.costPrice == null ? "" : String(product.costPrice),
      supplierId: product.supplierId ?? "",
      isReturned: product.isReturned ?? false,
    });
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const price = Number(form.price);
    const costPrice = form.costPrice === "" ? undefined : Number(form.costPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setError("El precio de venta debe ser mayor a cero.");
      return;
    }
    if (
      costPrice !== undefined &&
      (!Number.isFinite(costPrice) || costPrice <= 0)
    ) {
      setError("El costo debe ser mayor a cero o dejarse vacío.");
      return;
    }

    const payload: ProductPayload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      description: form.description.trim() || undefined,
      price,
      costPrice,
      supplierId: form.supplierId || null,
      isReturned: form.isReturned,
    };

    if (
      editing &&
      Number(editing.price) !== price &&
      !window.confirm(
        `¿Confirmás el cambio de precio de ${formatCurrency(editing.price)} a ${formatCurrency(price)}?`,
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      if (editing) {
        await updateProduct(editing.productId, payload);
      } else {
        await createProduct(payload);
      }
      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await loadProducts();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar el producto.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(product: ProductRecord) {
    if (!window.confirm(`¿Desactivar ${product.name}?`)) return;
    setError("");
    try {
      await deactivateProduct(product.productId);
      await loadProducts();
    } catch (deactivateError) {
      setError(
        deactivateError instanceof Error
          ? deactivateError.message
          : "No se pudo desactivar el producto.",
      );
    }
  }

  async function showPriceHistory(product: ProductRecord) {
    setHistoryProduct(product);
    setPriceHistory([]);
    setHistoryError("");
    setHistoryLoading(true);
    try {
      setPriceHistory(await getProductPriceHistory(product.productId));
    } catch (loadError) {
      setHistoryError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar el historial de precios.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  async function showSalesHistory(product: ProductRecord) {
    setSalesHistoryProduct(product);
    setSalesHistory([]);
    setSalesStatistics(null);
    setSalesHistoryPage(1);
    setSalesError("");
    setSalesLoading(true);
    try {
      const filters = {
        from: salesFrom || undefined,
        to: salesTo || undefined,
      };
      const [history, statistics] = await Promise.all([
        getProductSalesHistory(product.productId, { ...filters, page: 1, limit: 10 }),
        getProductStatistics(product.productId, filters),
      ]);
      setSalesHistory(history.items);
      setSalesHistoryTotal(history.total);
      setSalesStatistics(statistics);
    } catch (loadError) {
      setSalesError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar el historial de ventas.",
      );
    } finally {
      setSalesLoading(false);
    }
  }

  async function loadSalesHistoryPage(page: number) {
    if (!salesHistoryProduct) return;
    try {
      setSalesLoading(true);
      setSalesError("");
      const history = await getProductSalesHistory(
        salesHistoryProduct.productId,
        {
          from: salesFrom || undefined,
          to: salesTo || undefined,
          page,
          limit: 10,
        },
      );
      setSalesHistory(history.items);
      setSalesHistoryTotal(history.total);
      setSalesHistoryPage(page);
    } catch (loadError) {
      setSalesError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar la página del historial.",
      );
    } finally {
      setSalesLoading(false);
    }
  }

  async function submitBulkIncrease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const percentage = Number(bulkPercentage);
    if (!Number.isFinite(percentage) || percentage <= 0) {
      setError("El porcentaje de aumento debe ser mayor a cero.");
      return;
    }

    const eligibleProducts = products.filter(
      (product) =>
        (selectedProductIds.length === 0 ||
          selectedProductIds.includes(product.productId)) &&
        (includeReturned || !product.isReturned),
    );
    if (eligibleProducts.length === 0) {
      setError("No hay productos activos seleccionados para actualizar.");
      return;
    }
    if (
      !window.confirm(
        `¿Aumentar un ${percentage}% el precio de ${eligibleProducts.length} producto(s)?`,
      )
    ) {
      return;
    }

    try {
      setBulkSaving(true);
      setError("");
      setSuccess("");
      const result = await bulkIncreasePrices({
        percentage,
        productIds: selectedProductIds,
        includeReturned,
      });
      setSuccess(`Precios actualizados: ${result.updatedCount} producto(s).`);
      setSelectedProductIds([]);
      setBulkDialogOpen(false);
      await loadProducts();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudieron actualizar los precios.",
      );
    } finally {
      setBulkSaving(false);
    }
  }

  function toggleProductSelection(productId: string) {
    setSelectedProductIds((selected) =>
      selected.includes(productId)
        ? selected.filter((id) => id !== productId)
        : [...selected, productId],
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Productos</h1>
          <p className="mt-2 text-white/60">
            Catálogo de productos disponibles para las operaciones comerciales.
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={startCreate} className={buttonClass}>
            <Plus size={18} />
            Nuevo producto
          </button>
        )}
        {canBulkPrice && (
          <button
            type="button"
            onClick={() => {
              setBulkDialogOpen(true);
              setError("");
            }}
            className="rounded-xl border border-[#F5A300]/40 px-4 py-2.5 font-semibold text-[#F5A300] transition hover:bg-[#F5A300]/10"
          >
            Aumento global
          </button>
        )}
        {canManage && (
          <Link
            href="/stock"
            className="rounded-xl border border-white/10 px-4 py-2.5 text-center font-semibold text-white/80 transition hover:bg-white/5"
          >
            Stock y abastecimiento
          </Link>
        )}
      </header>

      {success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-300"
        >
          {success}
        </p>
      )}

      {bulkDialogOpen && canBulkPrice && (
        <form
          onSubmit={submitBulkIncrease}
          className="space-y-4 rounded-2xl border border-[#F5A300]/20 bg-[#101927] p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">Aumento global</h2>
            <button
              type="button"
              onClick={() => setBulkDialogOpen(false)}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar aumento global"
            >
              <X size={18} />
            </button>
          </div>
          <label className="block max-w-xs space-y-1.5 text-sm text-white/70">
            Porcentaje de aumento
            <input
              required
              type="number"
              min="0.0001"
              step="0.0001"
              value={bulkPercentage}
              onChange={(event) => setBulkPercentage(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex items-center gap-3 text-sm text-white/70">
            <input
              type="checkbox"
              checked={includeReturned}
              onChange={(event) => setIncludeReturned(event.target.checked)}
              className="h-4 w-4 accent-[#F5A300]"
            />
            Incluir productos devueltos
          </label>
          <p className="text-sm text-white/50">
            {selectedProductIds.length > 0
              ? `${selectedProductIds.length} producto(s) seleccionado(s).`
              : "Sin selección individual: se actualizarán todos los productos activos."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={bulkSaving} className={buttonClass}>
              {bulkSaving ? "Actualizando..." : "Revisar y aplicar"}
            </button>
            <button
              type="button"
              onClick={() => setBulkDialogOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-white/70 hover:bg-white/5"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-[#F5A300]/20 bg-[#F5A300]/5 px-4 py-3 text-sm text-white/70">
        Esta vista administra el catálogo comercial. El backend actual no
        expone existencias ni movimientos de stock, por lo que no se muestran
        cantidades inventadas.
      </div>

      {canViewInsights && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
          <div>
            <h2 className="text-xl font-semibold text-white">Más vendidos</h2>
            <p className="mt-1 text-sm text-white/50">
              Ventas confirmadas de la sociedad, agrupadas desde el historial real.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1.5 text-sm text-white/70">
              Desde
              <input
                type="date"
                value={salesFrom}
                onChange={(event) => setSalesFrom(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Hasta
              <input
                type="date"
                value={salesTo}
                onChange={(event) => setSalesTo(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Mostrar
              <select
                value={rankingLimit}
                onChange={(event) => setRankingLimit(Number(event.target.value))}
                className={inputClass}
              >
                <option value={5}>5 productos</option>
                <option value={10}>10 productos</option>
                <option value={20}>20 productos</option>
              </select>
            </label>
            <label className="flex h-11 items-center gap-2 text-sm text-white/70">
              <input
                type="checkbox"
                checked={includeReturnedInRanking}
                onChange={(event) =>
                  setIncludeReturnedInRanking(event.target.checked)
                }
                className="h-4 w-4 accent-[#F5A300]"
              />
              Incluir devueltos
            </label>
            <button
              type="button"
              onClick={() => void loadTopSelling()}
              disabled={topSellingLoading}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
            >
              {topSellingLoading ? "Cargando..." : "Actualizar"}
            </button>
          </div>
          {topSellingError ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
              <span role="alert">{topSellingError}</span>
              <button
                type="button"
                onClick={() => void loadTopSelling()}
                className="font-semibold underline"
              >
                Reintentar
              </button>
            </div>
          ) : topSellingLoading ? (
            <p className="py-4 text-center text-white/60">
              Cargando estadísticas de productos...
            </p>
          ) : topSelling.length === 0 ? (
            <p className="py-4 text-center text-white/50">
              No hay ventas confirmadas en el período seleccionado.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-white/40">
                  <tr>
                    <th className="px-3 py-2">Producto</th>
                    <th className="px-3 py-2 text-right">Unidades</th>
                    <th className="px-3 py-2 text-right">Ventas</th>
                    <th className="px-3 py-2 text-right">Monto vendido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-white/80">
                  {topSelling.map((product) => (
                    <tr key={product.productId}>
                      <td className="px-3 py-3">
                        <p className="font-medium text-white">{product.name}</p>
                        <p className="text-xs text-white/40">
                          {[product.brand, product.model].filter(Boolean).join(" · ")}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">{product.unitsSold}</td>
                      <td className="px-3 py-3 text-right">{product.salesCount}</td>
                      <td className="px-3 py-3 text-right">
                        {formatCurrency(product.totalSalesAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {supplierError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
          <span role="alert">{supplierError}</span>
          <button
            type="button"
            onClick={() => void loadProducts()}
            className="font-semibold underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {formOpen && canManage && (
        <form
          onSubmit={submit}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#101927] p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">
              {editing ? "Editar producto" : "Nuevo producto"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar formulario"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm text-white/70">
              Nombre *
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Marca *
              <input
                required
                value={form.brand}
                onChange={(event) =>
                  setForm({ ...form, brand: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Modelo *
              <input
                required
                value={form.model}
                onChange={(event) =>
                  setForm({ ...form, model: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Precio de venta *
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Proveedor
              <select
                value={form.supplierId}
                onChange={(event) =>
                  setForm({ ...form, supplierId: event.target.value })
                }
                className={inputClass}
                disabled={!!supplierError}
              >
                <option value="">Sin proveedor</option>
                {editing?.supplierId &&
                  !suppliers.some((supplier) => supplier.supplierId === editing.supplierId && supplier.active) && (
                    <option value={editing.supplierId} disabled>
                      {suppliers.find((supplier) => supplier.supplierId === editing.supplierId)?.name ?? "Proveedor no disponible"} (inactivo o no disponible)
                    </option>
                  )}
                {suppliers.filter((supplier) => supplier.active).map((supplier) => (
                  <option key={supplier.supplierId} value={supplier.supplierId}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            {canManage && (
              <label className="flex items-center gap-3 self-end rounded-xl border border-white/10 bg-[#0B1220] p-3 text-sm text-white/70">
                <input
                  type="checkbox"
                  checked={form.isReturned}
                  onChange={(event) =>
                    setForm({ ...form, isReturned: event.target.checked })
                  }
                  className="h-4 w-4 accent-[#F5A300]"
                />
                Producto devuelto
              </label>
            )}
            <label className="space-y-1.5 text-sm text-white/70">
              Precio de costo
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.costPrice}
                onChange={(event) =>
                  setForm({ ...form, costPrice: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70 sm:col-span-2 lg:col-span-3">
              Descripción
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className={`${inputClass} h-auto py-3`}
              />
            </label>
          </div>

          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? "Guardando..."
                : editing
                  ? "Guardar cambios"
                  : "Crear producto"}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-white/70 hover:bg-white/5"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, marca o modelo"
            className={`${inputClass} pl-10`}
          />
        </div>

        {error && !formOpen && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
            <span role="alert">{error}</span>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="font-semibold underline"
            >
              Reintentar
            </button>
          </div>
        )}
        {loading ? (
          <p className="py-8 text-center text-white/60">Cargando productos...</p>
        ) : filteredProducts.length === 0 ? (
          <p className="py-8 text-center text-white/50">
            No hay productos para mostrar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-white/40">
                <tr>
                  {canBulkPrice && <th className="px-3 py-3">Incluir</th>}
                  <th className="px-3 py-3">Producto</th>
                  <th className="px-3 py-3">Proveedor</th>
                  <th className="px-3 py-3 text-right">Precio venta</th>
                  {canManage && <th className="px-3 py-3 text-right">Costo</th>}
                  {(canManage || canViewInsights) && (
                    <th className="px-3 py-3 text-right">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredProducts.map((product) => (
                  <tr key={product.productId} className="text-white/80">
                    {canBulkPrice && (
                      <td className="px-3 py-4">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(product.productId)}
                          onChange={() => toggleProductSelection(product.productId)}
                          aria-label={`Seleccionar ${product.name} para aumento global`}
                          className="h-4 w-4 accent-[#F5A300]"
                        />
                      </td>
                    )}
                    <td className="px-3 py-4">
                      <p className="font-medium text-white">{product.name}</p>
                      <p className="mt-1 text-xs text-white/40">
                        {[product.brand, product.model].filter(Boolean).join(" · ")}
                      </p>
                      {product.isReturned && (
                        <span className="mt-2 inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                          Devuelto
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      {suppliers.find(
                        (supplier) =>
                          supplier.supplierId === product.supplierId,
                      )?.name ?? "—"}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-white">
                      {formatCurrency(product.price)}
                    </td>
                    {canManage && (
                      <td className="px-3 py-4 text-right">
                        {product.costPrice == null
                          ? "—"
                          : formatCurrency(product.costPrice)}
                      </td>
                    )}
                    {(canManage || canViewInsights) && (
                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                          {canManage && (
                            <>
                              <Link
                                href={`/products/${product.productId}`}
                                className="rounded-lg border border-white/10 px-3 py-2 text-white/70 hover:bg-white/5"
                              >
                                Detalle
                              </Link>
                              <button
                                type="button"
                                onClick={() => startEdit(product)}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-white/70 hover:bg-white/5"
                              >
                                <Pencil size={14} /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => void showPriceHistory(product)}
                                className="rounded-lg border border-white/10 px-3 py-2 text-white/70 hover:bg-white/5"
                              >
                                Precios
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeactivate(product)}
                                className="rounded-lg border border-red-400/20 px-3 py-2 text-red-300 hover:bg-red-500/10"
                              >
                                Desactivar
                              </button>
                            </>
                          )}
                          {canViewInsights && (
                            <button
                              type="button"
                              onClick={() => void showSalesHistory(product)}
                              className="rounded-lg border border-white/10 px-3 py-2 text-white/70 hover:bg-white/5"
                            >
                              Ventas
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {historyProduct && canManage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="price-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <section className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#101927] p-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="price-history-title" className="text-xl font-semibold text-white">
                Historial de precios · {historyProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Cerrar historial de precios"
              >
                <X size={18} />
              </button>
            </div>
            {historyLoading ? (
              <p className="py-6 text-center text-white/60">Cargando historial...</p>
            ) : historyError ? (
              <p role="alert" className="py-6 text-center text-red-300">
                {historyError}
              </p>
            ) : priceHistory.length === 0 ? (
              <p className="py-6 text-center text-white/50">
                Todavía no hay cambios de precio registrados.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-white/40">
                    <tr>
                      <th className="px-3 py-2">Fecha</th>
                      <th className="px-3 py-2 text-right">Anterior</th>
                      <th className="px-3 py-2 text-right">Nuevo</th>
                      <th className="px-3 py-2">Tipo</th>
                      <th className="px-3 py-2">Usuario</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-white/80">
                    {priceHistory.map((entry) => (
                      <tr key={entry.historyId}>
                        <td className="px-3 py-3">
                          {new Date(entry.createdAt).toLocaleString("es-AR")}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {formatCurrency(entry.previousPrice)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {formatCurrency(entry.newPrice)}
                        </td>
                        <td className="px-3 py-3">
                          {entry.changeType === "bulk" ? "Global" : "Individual"}
                        </td>
                        <td
                          className="px-3 py-3 font-mono text-xs"
                          title={entry.changedBy}
                        >
                          {entry.changedBy.slice(0, 8)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {salesHistoryProduct && canViewInsights && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-sales-title"
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
              >
                <section className="max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#101927] p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h2 id="product-sales-title" className="text-xl font-semibold text-white">
                        Historial de ventas · {salesHistoryProduct.name}
                      </h2>
                      {salesStatistics && (
                        <p className="mt-2 text-sm text-white/60">
                          {salesStatistics.unitsSold} unidades · {salesStatistics.salesCount} ventas ·{" "}
                          {formatCurrency(salesStatistics.totalSalesAmount)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSalesHistoryProduct(null)}
                      className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                      aria-label="Cerrar historial de ventas"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  {salesLoading ? (
                    <p className="py-6 text-center text-white/60">
                      Cargando historial de ventas...
                    </p>
                  ) : salesError ? (
                    <p role="alert" className="py-6 text-center text-red-300">
                      {salesError}
                    </p>
                  ) : salesHistory.length === 0 ? (
                    <p className="py-6 text-center text-white/50">
                      No hay ventas confirmadas para este producto en el período.
                    </p>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-sm">
                          <thead className="text-xs uppercase tracking-wide text-white/40">
                            <tr>
                              <th className="px-3 py-2">Fecha</th>
                              <th className="px-3 py-2">Venta</th>
                              <th className="px-3 py-2">Cliente</th>
                              <th className="px-3 py-2">Vendedor</th>
                              <th className="px-3 py-2 text-right">Cantidad</th>
                              <th className="px-3 py-2 text-right">Unitario</th>
                              <th className="px-3 py-2 text-right">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 text-white/80">
                            {salesHistory.map((sale) => (
                              <tr key={sale.saleId}>
                                <td className="px-3 py-3">
                                  {new Date(sale.saleDate).toLocaleDateString("es-AR")}
                                </td>
                                <td className="px-3 py-3">{sale.saleId.slice(0, 8)}</td>
                                <td className="px-3 py-3">{sale.clientName || "—"}</td>
                                <td className="px-3 py-3">{sale.sellerName || "—"}</td>
                                <td className="px-3 py-3 text-right">{sale.quantity}</td>
                                <td className="px-3 py-3 text-right">
                                  {formatCurrency(sale.unitPrice)}
                                </td>
                                <td className="px-3 py-3 text-right">
                                  {formatCurrency(sale.subtotal)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-sm text-white/60">
                        <span>
                          {salesHistoryTotal} registros · página {salesHistoryPage} de{" "}
                          {Math.max(1, Math.ceil(salesHistoryTotal / 10))}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={salesHistoryPage <= 1 || salesLoading}
                            onClick={() => void loadSalesHistoryPage(salesHistoryPage - 1)}
                            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                          >
                            Anterior
                          </button>
                          <button
                            type="button"
                            disabled={
                              salesHistoryPage >= Math.ceil(salesHistoryTotal / 10) ||
                              salesLoading
                            }
                            onClick={() => void loadSalesHistoryPage(salesHistoryPage + 1)}
                            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                          >
                            Siguiente
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
