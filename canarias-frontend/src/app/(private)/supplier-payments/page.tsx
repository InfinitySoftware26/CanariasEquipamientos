"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

import { getSuppliers } from "@/services/suppliers/suppliers.service";
import {
  createSupplierPayment,
  getSupplierPayments,
} from "@/services/supplier-payments/supplier-payments.service";
import { downloadSupplierPaymentsExcel } from "@/services/reports/reports.service";
import { SupplierPayment } from "@/types/supplier-payments/supplier-payment.types";
import { Supplier } from "@/types/suppliers/supplier.types";
import { PaymentMethod } from "@/types/payments/payment.types";
import { getCashboxes } from "@/services/cashbox/cashbox.service";
import {
  FinancialAccount,
  getFinancialAccounts,
} from "@/services/financial-accounts/financial-accounts.service";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";
const methods: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Efectivo" },
  { value: "transfer", label: "Transferencia" },
  { value: "card", label: "Tarjeta" },
  { value: "check", label: "Cheque" },
  { value: "mixed", label: "Medio mixto" },
];

function currency(value: number | string) {
  return `$${Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateTime(value: string) {
  return new Date(value).toLocaleString("es-AR");
}

export default function SupplierPaymentsPage() {
  const [payments, setPayments] = useState<SupplierPayment[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [compatibleAccounts, setCompatibleAccounts] = useState<FinancialAccount[]>([]);
  const [hasOpenCashbox, setHasOpenCashbox] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    supplierId: "",
    accountId: "",
    idempotencyKey: "",
    amount: "",
    method: "transfer" as PaymentMethod,
    notes: "",
  });

  const supplierById = useMemo(
    () => new Map(suppliers.map((supplier) => [supplier.supplierId, supplier])),
    [suppliers],
  );
  const total = useMemo(
    () => payments.reduce((sum, payment) => sum + Number(payment.amount), 0),
    [payments],
  );

  function updateForm(patch: Partial<typeof form>) {
    setForm((current) => ({
      ...current,
      ...patch,
      idempotencyKey: crypto.randomUUID(),
    }));
  }

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [paymentData, supplierData, accountData, cashboxData] = await Promise.all([
        getSupplierPayments({ from: from || undefined, to: to || undefined }),
        getSuppliers(true),
        getFinancialAccounts(),
        getCashboxes(),
      ]);
      setPayments(paymentData);
      setSuppliers(supplierData.filter((supplier) => supplier.active));
      setAccounts(accountData);
      setHasOpenCashbox(cashboxData.some((cashbox) => cashbox.status === "open"));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los pagos a proveedores.",
      );
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    let active = true;
    void getFinancialAccounts({ activeOnly: true, method: form.method })
      .then((rows) => {
        if (!active) return;
        setCompatibleAccounts(rows);
        setForm((current) => ({
          ...current,
          accountId:
            rows.length === 1
              ? rows[0].accountId
              : rows.some((account) => account.accountId === current.accountId)
                ? current.accountId
                : "",
        }));
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las cuentas compatibles.",
        );
      });
    return () => {
      active = false;
    };
  }, [form.method]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.supplierId) {
      setError("Seleccioná un proveedor activo.");
      return;
    }
    if (!form.accountId) {
      setError("Seleccioná una cuenta financiera compatible.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("El importe debe ser mayor a cero.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const idempotencyKey = form.idempotencyKey || crypto.randomUUID();
      setForm((current) => ({ ...current, idempotencyKey }));
      await createSupplierPayment({
        supplierId: form.supplierId,
        accountId: form.accountId,
        idempotencyKey,
        amount,
        method: form.method,
        notes: form.notes.trim() || undefined,
      });
      setFormOpen(false);
      setForm({
        supplierId: "",
        accountId: "",
        idempotencyKey: "",
        amount: "",
        method: "transfer",
        notes: "",
      });
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo registrar el pago.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function exportReport() {
    try {
      setError("");
      await downloadSupplierPaymentsExcel({
        from: from || undefined,
        to: to || undefined,
      });
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "No se pudo descargar el reporte.",
      );
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Pagos a proveedores</h1>
          <p className="mt-2 text-white/60">
            Registrá pagos y consultá el historial de egresos a proveedores.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void exportReport()}
            className="rounded-xl border border-white/10 bg-[#101927] px-4 py-2.5 font-semibold text-white transition hover:bg-white/10"
          >
            Descargar Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setForm({
                supplierId: "",
                accountId: "",
                idempotencyKey: crypto.randomUUID(),
                amount: "",
                method: "transfer",
                notes: "",
              });
              setFormOpen(true);
              setError("");
            }}
            disabled={suppliers.length === 0 || !hasOpenCashbox || compatibleAccounts.length === 0}
            className={buttonClass}
          >
            <Plus size={18} />
            Registrar pago
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-[#F5A300]/20 bg-[#F5A300]/5 px-4 py-3 text-sm text-white/70">
        Total del período: <strong className="text-white">{currency(total)}</strong>.
        Cada pago exige caja abierta y cuenta compatible; el egreso, la imputación opcional y el recibo se registran en una única transacción.
        {!hasOpenCashbox && (
          <span className="ml-1 text-amber-200">Abrí una caja antes de registrar pagos.</span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={submit}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#101927] p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">Nuevo pago</h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm text-white/60 hover:text-white"
            >
              Cancelar
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1.5 text-sm text-white/70">
              Proveedor *
              <select
                required
                value={form.supplierId}
                onChange={(event) =>
                  updateForm({ supplierId: event.target.value })
                }
                className={inputClass}
              >
                <option value="">Seleccionar</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.supplierId} value={supplier.supplierId}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Cuenta de origen *
              <select
                required
                value={form.accountId}
                onChange={(event) => updateForm({ accountId: event.target.value })}
                className={inputClass}
              >
                <option value="">Seleccionar cuenta</option>
                {compatibleAccounts.map((account) => (
                  <option key={account.accountId} value={account.accountId}>
                    {account.name} · {currency(account.balance)}
                  </option>
                ))}
              </select>
              {compatibleAccounts.length === 0 && (
                <span className="block text-xs text-amber-200">
                  No hay cuentas activas compatibles con este medio de pago.
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Importe *
              <input
                required
                min="0.01"
                step="0.01"
                type="number"
                value={form.amount}
                onChange={(event) => updateForm({ amount: event.target.value })}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Medio de pago *
              <select
                value={form.method}
                onChange={(event) =>
                  updateForm({
                    method: event.target.value as PaymentMethod,
                    accountId: "",
                  })
                }
                className={inputClass}
              >
                {methods.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Notas
              <input
                maxLength={500}
                value={form.notes}
                onChange={(event) => updateForm({ notes: event.target.value })}
                className={inputClass}
              />
            </label>
          </div>
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? "Guardando..." : "Guardar pago"}
          </button>
        </form>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1.5 text-sm text-white/70">
          Desde
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="space-y-1.5 text-sm text-white/70">
          Hasta
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className={inputClass}
          />
        </label>
        <div className="flex items-end sm:col-span-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Actualizar
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        {loading ? (
          <p className="p-6 text-white/60">Cargando pagos...</p>
        ) : payments.length === 0 ? (
          <p className="p-6 text-center text-white/50">
            No hay pagos a proveedores para el período seleccionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Fecha</th>
                  <th className="px-5 py-3 font-medium">Proveedor</th>
                  <th className="px-5 py-3 font-medium">Medio</th>
                  <th className="px-5 py-3 font-medium">Cuenta</th>
                  <th className="px-5 py-3 font-medium">Notas</th>
                  <th className="px-5 py-3 text-right font-medium">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {payments.map((payment) => (
                  <tr key={payment.supplierPaymentId}>
                    <td className="px-5 py-3">{dateTime(payment.paymentDate)}</td>
                    <td className="px-5 py-3">
                      {supplierById.get(payment.supplierId)?.name ?? "Proveedor"}
                    </td>
                    <td className="px-5 py-3">
                      {accounts.find((account) => account.accountId === payment.accountId)?.name ??
                        payment.accountId.slice(0, 8)}
                    </td>
                    <td className="px-5 py-3">
                      {methods.find((method) => method.value === payment.method)?.label ??
                        payment.method}
                    </td>
                    <td className="px-5 py-3">{payment.notes || "—"}</td>
                    <td className="px-5 py-3 text-right font-semibold text-white">
                      {currency(payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
