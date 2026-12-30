"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getSuppliers } from "@/services/suppliers/suppliers.service";
import { Supplier } from "@/types/suppliers/supplier.types";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";
import {
  cancelStockPurchaseOrder,
  createRecoveredStockMovement,
  createStockMovement,
  createStockPurchaseOrder,
  getStockBalances,
  getStockMovements,
  getStockPurchaseOrders,
  getStockRequirements,
  receiveStockPurchaseOrder,
  StockBalance,
  StockMovement,
  StockPurchaseOrder,
  StockRequirement,
} from "@/services/stock/stock.service";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";

function currency(value: number | string) {
  return Number(value).toLocaleString("es-AR");
}

function productLabel(product: Pick<StockBalance, "name" | "brand" | "model">) {
  return `${product.name} ${product.brand} ${product.model}`.trim();
}

export default function StockPage() {
  const activeRole = useAuthStore((state) => state.activeRole);
  const canManage = [
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
  ].includes(activeRole as StaffRole);

  const [balances, setBalances] = useState<StockBalance[]>([]);
  const [requirements, setRequirements] = useState<StockRequirement[]>([]);
  const [orders, setOrders] = useState<StockPurchaseOrder[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>(
    [],
  );
  const [orderQuantities, setOrderQuantities] = useState<
    Record<string, string>
  >({});
  const [movementForm, setMovementForm] = useState({
    productId: "",
    type: "income" as "income" | "expense",
    quantity: "1",
    notes: "",
    recovered: false,
  });
  const [pendingOrder, setPendingOrder] = useState<{
    id: string;
    action: "receive" | "cancel";
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const [stock, needs, purchaseOrders, stockMovements, supplierRows] =
        await Promise.all([
          getStockBalances(),
          getStockRequirements(),
          getStockPurchaseOrders(),
          getStockMovements(),
          getSuppliers(),
        ]);
      setBalances(stock);
      setRequirements(needs);
      setOrders(purchaseOrders);
      setMovements(stockMovements);
      setSuppliers(supplierRows.filter((supplier) => supplier.active));
      setMovementForm((current) => ({
        ...current,
        productId: current.productId || stock[0]?.productId || "",
      }));
      setSupplierId(
        (current) =>
          current ||
          supplierRows.find((supplier) => supplier.active)?.supplierId ||
          "",
      );
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los datos de inventario.",
      );
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pendingNeeds = useMemo(
    () => requirements.filter((need) => need.quantityToOrder > 0),
    [requirements],
  );
  const openOrders = useMemo(
    () => orders.filter((order) => order.status === "open"),
    [orders],
  );

  if (!canManage) {
    return (
      <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-100">
        El módulo de Stock está disponible para Administración, Gerencia y Super administración.
      </div>
    );
  }

  function toggleRequirement(need: StockRequirement) {
    setSelectedRequirements((current) =>
      current.includes(need.stockRequirementId)
        ? current.filter((id) => id !== need.stockRequirementId)
        : [...current, need.stockRequirementId],
    );
    setOrderQuantities((current) => ({
      ...current,
      [need.stockRequirementId]: String(need.quantityToOrder),
    }));
  }

  async function submitPurchaseOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supplierId) {
      setError("Seleccioná un proveedor activo.");
      return;
    }
    const items = selectedRequirements
      .map((stockRequirementId) => {
        const requirement = pendingNeeds.find(
          (need) => need.stockRequirementId === stockRequirementId,
        );
        return {
          stockRequirementId,
          productId: requirement?.productId ?? "",
          quantity: Number(orderQuantities[stockRequirementId]),
        };
      })
      .filter((item) => item.productId && Number.isInteger(item.quantity));
    if (items.length === 0 || items.some((item) => item.quantity <= 0)) {
      setError("Seleccioná al menos una necesidad con cantidad válida.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      await createStockPurchaseOrder({ supplierId, items });
      setSelectedRequirements([]);
      setOrderQuantities({});
      setNotice("Pedido de compra creado. El stock no cambia hasta registrar la recepción.");
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo crear el pedido de compra.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(movementForm.quantity);
    if (!movementForm.productId || !Number.isInteger(quantity) || quantity <= 0) {
      setError("Seleccioná un producto e ingresá una cantidad entera mayor a cero.");
      return;
    }
    if (!movementForm.notes.trim()) {
      setError("El movimiento debe tener un motivo u observación.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      const payload = {
        productId: movementForm.productId,
        type: movementForm.type,
        quantity,
        notes: movementForm.notes.trim(),
      };
      if (movementForm.recovered) {
        await createRecoveredStockMovement(payload);
      } else {
        await createStockMovement(payload);
      }
      setMovementForm((current) => ({
        ...current,
        quantity: "1",
        notes: "",
        recovered: false,
      }));
      setNotice("Movimiento de inventario registrado.");
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo registrar el movimiento.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmOrderAction() {
    if (!pendingOrder) return;
    try {
      setSaving(true);
      setError("");
      if (pendingOrder.action === "receive") {
        await receiveStockPurchaseOrder(pendingOrder.id);
        setNotice("Recepción registrada y existencias actualizadas.");
      } else {
        await cancelStockPurchaseOrder(pendingOrder.id);
        setNotice("Pedido cancelado; sus cantidades vuelven a quedar pendientes.");
      }
      setPendingOrder(null);
      await loadData();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "No se pudo completar la operación.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Stock y abastecimiento</h1>
          <p className="mt-2 text-white/60">
            Existencias, necesidades generadas por ventas, pedidos y movimientos auditables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-white/80 hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Actualizar
        </button>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Productos inventariados" value={balances.length} />
        <SummaryCard
          label="Unidades disponibles"
          value={balances.reduce((sum, balance) => sum + balance.quantity, 0)}
        />
        <SummaryCard label="Necesidades pendientes de compra" value={pendingNeeds.length} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        <div className="border-b border-white/10 p-5">
          <h2 className="text-xl font-semibold text-white">Existencias por producto</h2>
          <p className="mt-1 text-sm text-white/50">
            Las cantidades provienen del backend; no se calculan en el navegador.
          </p>
        </div>
        {loading ? (
          <p className="p-5 text-white/60">Cargando inventario...</p>
        ) : balances.length === 0 ? (
          <p className="p-5 text-white/50">No hay productos asociados a esta sociedad.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Producto</th>
                  <th className="px-5 py-3 font-medium">Estado</th>
                  <th className="px-5 py-3 text-right font-medium">Disponible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {balances.map((balance) => (
                  <tr key={balance.productId}>
                    <td className="px-5 py-3">
                      {productLabel(balance)}
                      {balance.isReturned && (
                        <span className="ml-2 rounded-full bg-amber-400/10 px-2 py-1 text-xs text-amber-200">
                          Devuelto
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">{balance.status}</td>
                    <td className="px-5 py-3 text-right font-semibold text-white">
                      {currency(balance.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {canManage && (
        <>
          <section className="grid gap-5 xl:grid-cols-2">
            <form
              onSubmit={submitPurchaseOrder}
              className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5"
            >
              <div>
                <h2 className="text-xl font-semibold text-white">Preparar pedido de compra</h2>
                <p className="mt-1 text-sm text-white/50">
                  Asociá las unidades a necesidades abiertas. El inventario aumenta al recibir el pedido.
                </p>
              </div>
              <label className="block space-y-1.5 text-sm text-white/70">
                Proveedor
                <select
                  required
                  value={supplierId}
                  onChange={(event) => setSupplierId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Seleccionar proveedor</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.supplierId} value={supplier.supplierId}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {pendingNeeds.length === 0 ? (
                  <p className="text-sm text-white/50">No hay cantidades pendientes de compra.</p>
                ) : (
                  pendingNeeds.map((need) => (
                    <label
                      key={need.stockRequirementId}
                      className="flex items-center gap-3 rounded-xl border border-white/10 p-3"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRequirements.includes(need.stockRequirementId)}
                        onChange={() => toggleRequirement(need)}
                        className="h-4 w-4 accent-[#F5A300]"
                      />
                      <span className="min-w-0 flex-1 text-sm text-white/80">
                        {productLabel(need.product)} · Venta {need.saleId.slice(0, 8)}
                        <span className="ml-2 text-white/40">
                          Faltan {need.quantityToOrder}
                        </span>
                      </span>
                      {selectedRequirements.includes(need.stockRequirementId) && (
                        <input
                          aria-label={`Cantidad a pedir de ${need.product.name}`}
                          type="number"
                          min="1"
                          max={need.quantityToOrder}
                          value={orderQuantities[need.stockRequirementId] ?? ""}
                          onChange={(event) =>
                            setOrderQuantities((current) => ({
                              ...current,
                              [need.stockRequirementId]: event.target.value,
                            }))
                          }
                          className="h-10 w-20 rounded-lg border border-white/10 bg-[#0B1220] px-2 text-right text-white"
                        />
                      )}
                    </label>
                  ))
                )}
              </div>
              <button type="submit" disabled={saving || !canManage} className={buttonClass}>
                {saving ? "Guardando..." : "Crear pedido"}
              </button>
            </form>

            <form
              onSubmit={submitMovement}
              className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5"
            >
              <div>
                <h2 className="text-xl font-semibold text-white">Movimiento manual autorizado</h2>
                <p className="mt-1 text-sm text-white/50">
                  Todo egreso valida disponibilidad y reservas; los productos recuperados requieren autorización explícita.
                </p>
              </div>
              <label className="block space-y-1.5 text-sm text-white/70">
                Producto
                <select
                  required
                  value={movementForm.productId}
                  onChange={(event) =>
                    setMovementForm({ ...movementForm, productId: event.target.value })
                  }
                  className={inputClass}
                >
                  <option value="">Seleccionar producto</option>
                  {balances.map((balance) => (
                    <option key={balance.productId} value={balance.productId}>
                      {productLabel(balance)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm text-white/70">
                  Tipo
                  <select
                    value={movementForm.type}
                    onChange={(event) =>
                      setMovementForm({
                        ...movementForm,
                        type: event.target.value as "income" | "expense",
                        recovered: false,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="income">Ingreso</option>
                    <option value="expense">Egreso</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm text-white/70">
                  Cantidad
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={movementForm.quantity}
                    onChange={(event) =>
                      setMovementForm({ ...movementForm, quantity: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm text-white/70">
                Motivo / observaciones
                <input
                  required
                  maxLength={500}
                  value={movementForm.notes}
                  onChange={(event) =>
                    setMovementForm({ ...movementForm, notes: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-white/70">
                <input
                  type="checkbox"
                  checked={movementForm.recovered}
                  disabled={movementForm.type !== "income"}
                  onChange={(event) =>
                    setMovementForm({ ...movementForm, recovered: event.target.checked })
                  }
                  className="h-4 w-4 accent-[#F5A300]"
                />
                Reingreso autorizado de producto devuelto
              </label>
              <button type="submit" disabled={saving} className={buttonClass}>
                {saving ? "Guardando..." : "Registrar movimiento"}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
            <div className="border-b border-white/10 p-5">
              <h2 className="text-xl font-semibold text-white">Pedidos de compra</h2>
            </div>
            {openOrders.length === 0 ? (
              <p className="p-5 text-white/50">No hay pedidos abiertos.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {openOrders.map((order) => (
                  <div
                    key={order.purchaseOrderId}
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        {order.supplier?.name ?? "Proveedor"} · {order.purchaseOrderId.slice(0, 8)}
                      </p>
                      <p className="mt-1 text-sm text-white/50">
                        {order.items
                          .map((item) => `${item.product?.name ?? "Producto"}: ${item.quantity}`)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingOrder({ id: order.purchaseOrderId, action: "receive" })}
                        className={buttonClass}
                      >
                        Registrar recepción
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingOrder({ id: order.purchaseOrderId, action: "cancel" })}
                        className="rounded-xl border border-red-500/30 px-4 py-2.5 text-red-300 hover:bg-red-500/10"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        <div className="border-b border-white/10 p-5">
          <h2 className="text-xl font-semibold text-white">Movimientos recientes</h2>
        </div>
        {movements.length === 0 ? (
          <p className="p-5 text-white/50">Todavía no hay movimientos de inventario.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Fecha</th>
                  <th className="px-5 py-3 font-medium">Producto</th>
                  <th className="px-5 py-3 font-medium">Tipo</th>
                  <th className="px-5 py-3 text-right font-medium">Cantidad</th>
                  <th className="px-5 py-3 font-medium">Origen / detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {movements.map((movement) => (
                  <tr key={movement.stockMovementId}>
                    <td className="px-5 py-3">
                      {new Date(movement.createdAt).toLocaleString("es-AR")}
                    </td>
                    <td className="px-5 py-3">
                      {movement.product
                        ? productLabel(movement.product)
                        : movement.productId}
                    </td>
                    <td className="px-5 py-3">{movement.type}</td>
                    <td className="px-5 py-3 text-right">{movement.quantity}</td>
                    <td className="px-5 py-3">{movement.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={pendingOrder !== null}
        onOpenChange={(open) => !open && setPendingOrder(null)}
        title={
          pendingOrder?.action === "receive"
            ? "Confirmar recepción física"
            : "Cancelar pedido de compra"
        }
        description={
          pendingOrder?.action === "receive"
            ? "Se incrementarán las existencias y se registrarán los movimientos de entrada."
            : "Las cantidades reservadas para este pedido volverán a quedar pendientes de compra."
        }
        confirmText={pendingOrder?.action === "receive" ? "Registrar recepción" : "Cancelar pedido"}
        cancelText="Volver"
        destructive={pendingOrder?.action === "cancel"}
        loading={saving}
        onConfirm={confirmOrderAction}
      />
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#101927] p-5">
      <p className="text-sm text-white/50">{label}</p>
      <p className="mt-2 text-2xl font-bold text-white">{currency(value)}</p>
    </div>
  );
}
