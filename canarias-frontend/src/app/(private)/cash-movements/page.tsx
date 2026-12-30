"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";

import { getCashboxes } from "@/services/cashbox/cashbox.service";
import {
  createCashMovement,
  createCashTransfer,
  getCashMovements,
} from "@/services/cash-movements/cash-movements.service";
import { getFinancialAccounts, FinancialAccount } from "@/services/financial-accounts/financial-accounts.service";
import { downloadCashMovementsExcel } from "@/services/reports/reports.service";
import {
  CashMovement,
  CashMovementType,
} from "@/types/cash-movements/cash-movement.types";
import { Cashbox } from "@/types/cashbox/cashbox.types";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";

function currency(value: number | string) {
  return `$${Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateTime(value: string) {
  return new Date(value).toLocaleString("es-AR");
}

function movementLabel(type: CashMovementType) {
  if (type === "income") return "Ingreso";
  if (type === "expense") return "Egreso";
  return "Transferencia";
}

export default function CashMovementsPage() {
  const [cashboxes, setCashboxes] = useState<Cashbox[]>([]);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [cashboxId, setCashboxId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    cashboxId: "",
    type: "expense" as "income" | "expense" | "transfer",
    accountId: "",
    destinationAccountId: "",
    amount: "",
    concept: "",
    idempotencyKey: "",
  });

  function updateForm(
    patch: Partial<typeof form>,
  ) {
    setForm((current) => ({
      ...current,
      ...patch,
      idempotencyKey: crypto.randomUUID(),
    }));
  }

  const openCashboxes = useMemo(
    () => cashboxes.filter((cashbox) => cashbox.status === "open"),
    [cashboxes],
  );

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [boxData, movementData, accountData] = await Promise.all([
        getCashboxes(),
        getCashMovements({ from: from || undefined, to: to || undefined }),
        getFinancialAccounts({ activeOnly: true }),
      ]);
      setCashboxes(boxData);
      setMovements(movementData);
      setAccounts(accountData);
      setForm((current) => ({
        ...current,
        accountId:
          accountData.find((account) => account.accountId === current.accountId)
            ?.accountId ??
          accountData[0]?.accountId ??
          "",
        destinationAccountId:
          accountData.find(
            (account) =>
              account.accountId === current.destinationAccountId &&
              account.accountId !== current.accountId,
          )?.accountId ??
          accountData.find((account) => account.accountId !== current.accountId)
            ?.accountId ??
          "",
      }));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los movimientos.",
      );
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredMovements = useMemo(
    () =>
      cashboxId
        ? movements.filter((movement) => movement.cashboxId === cashboxId)
        : movements,
    [cashboxId, movements],
  );
  const cashboxDateById = useMemo(
    () =>
      new Map(
        cashboxes.map((cashbox) => [
          cashbox.cashboxId,
          dateTime(cashbox.openingDate),
        ]),
      ),
    [cashboxes],
  );
  const accountNameById = useMemo(
    () => new Map(accounts.map((account) => [account.accountId, account.name])),
    [accounts],
  );

  function openForm() {
    setForm({
      cashboxId: openCashboxes[0]?.cashboxId ?? "",
      type: "expense",
      accountId: accounts[0]?.accountId ?? "",
      destinationAccountId: accounts[1]?.accountId ?? "",
      amount: "",
      concept: "",
      idempotencyKey: "",
    });
    setFormOpen(true);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.cashboxId) {
      setError("Seleccioná una caja abierta.");
      return;
    }
    if (form.type === "transfer") {
      if (
        !form.accountId ||
        !form.destinationAccountId ||
        form.accountId === form.destinationAccountId
      ) {
        setError("Seleccioná cuentas de origen y destino diferentes.");
        return;
      }
    } else if (!form.accountId) {
      setError("Seleccioná la cuenta financiera afectada.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("El importe debe ser mayor a cero.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      if (form.type === "transfer") {
        const idempotencyKey = form.idempotencyKey || crypto.randomUUID();
        setForm((current) => ({ ...current, idempotencyKey }));
        await createCashTransfer({
          cashboxId: form.cashboxId,
          sourceAccountId: form.accountId,
          destinationAccountId: form.destinationAccountId,
          amount,
          concept: form.concept.trim(),
          idempotencyKey,
        });
      } else {
        await createCashMovement({
          cashboxId: form.cashboxId,
          accountId: form.accountId,
          type: form.type,
          amount,
          concept: form.concept.trim(),
        });
      }
      setFormOpen(false);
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

  async function exportReport() {
    try {
      setExporting(true);
      setError("");
      await downloadCashMovementsExcel({
        from: from || undefined,
        to: to || undefined,
      });
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "No se pudo descargar el reporte.",
      );
    } finally {
      setExporting(false);
    }
  }

  const selectedCashbox = cashboxes.find((cashbox) => cashbox.cashboxId === cashboxId);

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Movimientos de caja</h1>
          <p className="mt-2 text-white/60">
            Consultá ingresos y egresos registrados y cargá nuevos movimientos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void exportReport()}
            disabled={exporting}
            className="rounded-xl border border-white/10 bg-[#101927] px-4 py-2.5 font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
          >
            {exporting ? "Descargando..." : "Descargar Excel"}
          </button>
          <button
            type="button"
            onClick={openForm}
            disabled={openCashboxes.length === 0 || accounts.length === 0}
            className={buttonClass}
          >
            <Plus size={18} />
            Nuevo movimiento
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-[#F5A300]/20 bg-[#F5A300]/5 px-4 py-3 text-sm text-white/70">
        Registrá ingresos y egresos en una cuenta, o transferencias atómicas entre cuentas de la sociedad.
        {openCashboxes.length === 0 && (
          <span>
            {" "}
            Para registrar movimientos, primero{" "}
            <Link href="/balances" className="font-semibold text-[#F5A300] underline">
              abrí una caja
            </Link>
            .
          </span>
        )}
        {accounts.length === 0 && (
          <span>
            {" "}
            Primero configurá una{" "}
            <Link href="/financial-accounts" className="font-semibold text-[#F5A300] underline">
              cuenta financiera
            </Link>
            .
          </span>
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
            <h2 className="text-xl font-semibold text-white">Registrar movimiento</h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm text-white/60 hover:text-white"
            >
              Cancelar
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm text-white/70">
              Caja abierta
              <select
                required
                value={form.cashboxId}
                onChange={(event) => updateForm({ cashboxId: event.target.value })}
                className={inputClass}
              >
                {openCashboxes.map((cashbox) => (
                  <option key={cashbox.cashboxId} value={cashbox.cashboxId}>
                    {dateTime(cashbox.openingDate)} · {currency(cashbox.openingBalance)}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Tipo
              <select
                value={form.type}
                onChange={(event) =>
                  updateForm({
                    type: event.target.value as "income" | "expense" | "transfer",
                  })
                }
                className={inputClass}
              >
                <option value="expense">Egreso</option>
                <option value="income">Ingreso</option>
                <option value="transfer">Transferencia</option>
              </select>
            </label>
            {form.type !== "transfer" ? (
              <label className="space-y-1.5 text-sm text-white/70">
                Cuenta financiera
                <select
                  required
                  value={form.accountId}
                  onChange={(event) => updateForm({ accountId: event.target.value })}
                  className={inputClass}
                >
                  <option value="">Seleccionar cuenta</option>
                  {accounts.map((account) => (
                    <option key={account.accountId} value={account.accountId}>
                      {account.name} · {currency(account.balance)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label className="space-y-1.5 text-sm text-white/70">
                  Cuenta de origen
                  <select
                    required
                    value={form.accountId}
                    onChange={(event) => updateForm({ accountId: event.target.value })}
                    className={inputClass}
                  >
                    <option value="">Seleccionar</option>
                    {accounts.map((account) => (
                      <option key={account.accountId} value={account.accountId}>
                        {account.name} · {currency(account.balance)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm text-white/70">
                  Cuenta de destino
                  <select
                    required
                    value={form.destinationAccountId}
                    onChange={(event) => updateForm({ destinationAccountId: event.target.value })}
                    className={inputClass}
                  >
                    <option value="">Seleccionar</option>
                    {accounts.map((account) => (
                      <option key={account.accountId} value={account.accountId}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label className="space-y-1.5 text-sm text-white/70">
              Importe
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
            <label className="space-y-1.5 text-sm text-white/70 sm:col-span-2 lg:col-span-3">
              Concepto
              <input
                required
                maxLength={200}
                value={form.concept}
                onChange={(event) => updateForm({ concept: event.target.value })}
                className={inputClass}
              />
            </label>
          </div>
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? "Guardando..." : "Guardar movimiento"}
          </button>
        </form>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <label className="space-y-1.5 text-sm text-white/70">
            Caja
            <select
              value={cashboxId}
              onChange={(event) => setCashboxId(event.target.value)}
              className={inputClass}
            >
              <option value="">Todas las cajas</option>
              {cashboxes.map((cashbox) => (
                <option key={cashbox.cashboxId} value={cashbox.cashboxId}>
                  {dateTime(cashbox.openingDate)} · {cashbox.status === "open" ? "Abierta" : "Cerrada"}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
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
        </div>
        {selectedCashbox && (
          <p className="text-xs text-white/45">
            Caja iniciada el {dateTime(selectedCashbox.openingDate)}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        {loading ? (
          <p className="p-6 text-white/60">Cargando movimientos...</p>
        ) : filteredMovements.length === 0 ? (
          <p className="p-6 text-center text-white/50">
            No hay movimientos para los filtros seleccionados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Fecha</th>
                  <th className="px-5 py-3 font-medium">Tipo</th>
                  <th className="px-5 py-3 font-medium">Concepto</th>
                  <th className="px-5 py-3 font-medium">Cuenta</th>
                  <th className="px-5 py-3 font-medium">Importe</th>
                  <th className="px-5 py-3 font-medium">Caja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {filteredMovements.map((movement) => (
                  <tr key={movement.movementId}>
                    <td className="px-5 py-3">{dateTime(movement.createdAt)}</td>
                    <td className="px-5 py-3">{movementLabel(movement.type)}</td>
                    <td className="px-5 py-3">{movement.concept}</td>
                    <td className="px-5 py-3">
                      {movement.type === "transfer"
                        ? `${accountNameById.get(movement.accountId) ?? "Origen"} → ${accountNameById.get(movement.destinationAccountId ?? "") ?? "Destino"}`
                        : accountNameById.get(movement.accountId) ?? "—"}
                    </td>
                    <td
                      className={`px-5 py-3 font-semibold ${
                        movement.type === "income" ? "text-emerald-300" : "text-white"
                      }`}
                    >
                      {movement.type === "transfer"
                        ? "↔ "
                        : movement.type === "expense"
                          ? "−"
                          : "+"}
                      {currency(movement.amount)}
                    </td>
                    <td className="px-5 py-3">
                      {cashboxDateById.get(movement.cashboxId) ?? "—"}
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
