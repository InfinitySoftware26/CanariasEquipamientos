"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, RefreshCw, Wallet } from "lucide-react";

import {
  closeCashbox,
  getCashboxBalance,
  getCashboxes,
  openCashbox,
} from "@/services/cashbox/cashbox.service";
import { downloadCashboxClosurePdf } from "@/services/reports/reports.service";
import { Cashbox, CashboxBalance } from "@/types/cashbox/cashbox.types";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";

function currency(value: number | string | null | undefined) {
  return `$${Number(value ?? 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function date(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("es-AR");
}

export default function BalancesPage() {
  const [cashboxes, setCashboxes] = useState<Cashbox[]>([]);
  const [activeBalance, setActiveBalance] = useState<CashboxBalance | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [closingBalance, setClosingBalance] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const activeCashbox = cashboxes.find((cashbox) => cashbox.status === "open");

  const loadCashboxes = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getCashboxes();
      const open = data.find((cashbox) => cashbox.status === "open");
      const balance = open ? await getCashboxBalance(open.cashboxId) : null;
      setCashboxes(data);
      setActiveBalance(balance);
      if (balance) setClosingBalance(String(balance.systemBalance));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las cajas.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCashboxes();
  }, [loadCashboxes]);

  async function handleOpen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      await openCashbox();
      await loadCashboxes();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "No se pudo abrir la caja.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeCashbox) return;
    const amount = Number(closingBalance);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("El saldo declarado no puede ser negativo.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      await closeCashbox(activeCashbox.cashboxId, { closingBalance: amount });
      await loadCashboxes();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "No se pudo cerrar la caja.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(cashbox: Cashbox) {
    try {
      setDownloadingId(cashbox.cashboxId);
      setError("");
      await downloadCashboxClosurePdf(cashbox.cashboxId);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "No se pudo descargar el cierre de caja.",
      );
    } finally {
      setDownloadingId("");
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Caja y balances</h1>
          <p className="mt-2 text-white/60">
            Apertura, saldo calculado y cierre de caja de la sociedad.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/financial-accounts"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101927] px-4 py-2.5 font-semibold text-white transition hover:bg-white/10"
          >
            Cuentas financieras
          </Link>
          <Link
            href="/cash-movements"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101927] px-4 py-2.5 font-semibold text-white transition hover:bg-white/10"
          >
            Ver movimientos
          </Link>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-white/60">Cargando caja...</p>
      ) : activeCashbox && activeBalance ? (
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#101927] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-[#F5A300]/10 p-3 text-[#F5A300]">
                <Wallet size={22} />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Caja abierta
                </h2>
                <p className="mt-1 text-sm text-white/50">
                  Apertura: {date(activeCashbox.openingDate)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadCashboxes()}
              disabled={loading}
              className="rounded-lg border border-white/10 p-2 text-white/70 hover:bg-white/10 disabled:opacity-50"
              aria-label="Actualizar caja"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <BalanceCard label="Saldo inicial" value={activeBalance.openingBalance} />
            <BalanceCard label="Saldo del sistema" value={activeBalance.systemBalance} />
            <BalanceCard
              label="Saldo declarado al cierre"
              value={activeBalance.declaredClosingBalance}
            />
          </div>

          <form
            onSubmit={handleClose}
            className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-end"
          >
            <label className="flex-1 space-y-1.5 text-sm text-white/70">
              Saldo contado para el cierre
              <input
                required
                min="0"
                step="0.01"
                type="number"
                value={closingBalance}
                onChange={(event) => setClosingBalance(event.target.value)}
                className={inputClass}
              />
            </label>
            <button type="submit" disabled={saving} className={buttonClass}>
              Cerrar caja
            </button>
          </form>
        </section>
      ) : (
        <form
          onSubmit={handleOpen}
          className="max-w-2xl space-y-5 rounded-2xl border border-white/10 bg-[#101927] p-5"
        >
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-[#F5A300]/10 p-3 text-[#F5A300]">
              <Wallet size={22} />
            </span>
            <div>
              <h2 className="text-xl font-semibold text-white">
                No hay una caja abierta
              </h2>
              <p className="text-sm text-white/50">
                El saldo inicial se calculará automáticamente con el cierre anterior.
              </p>
            </div>
          </div>
          <button type="submit" disabled={saving} className={buttonClass}>
            Abrir caja
          </button>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        <div className="border-b border-white/10 px-5 py-4">
          <h2 className="font-semibold text-white">Historial de cajas</h2>
        </div>
        {cashboxes.length === 0 ? (
          <p className="p-5 text-sm text-white/50">Todavía no hay cajas registradas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Apertura</th>
                  <th className="px-5 py-3 font-medium">Cierre</th>
                  <th className="px-5 py-3 font-medium">Saldo inicial</th>
                  <th className="px-5 py-3 font-medium">Saldo declarado</th>
                  <th className="px-5 py-3 font-medium">Estado</th>
                  <th className="px-5 py-3 text-right font-medium">Informe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {cashboxes.map((cashbox) => (
                  <tr key={cashbox.cashboxId}>
                    <td className="px-5 py-3">{date(cashbox.openingDate)}</td>
                    <td className="px-5 py-3">
                      {cashbox.closedAt ? date(cashbox.closedAt) : "—"}
                    </td>
                    <td className="px-5 py-3">{currency(cashbox.openingBalance)}</td>
                    <td className="px-5 py-3">{currency(cashbox.closingBalance)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          cashbox.status === "open"
                            ? "bg-emerald-500/10 text-emerald-300"
                            : "bg-white/10 text-white/60"
                        }`}
                      >
                        {cashbox.status === "open" ? "Abierta" : "Cerrada"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDownload(cashbox)}
                        disabled={downloadingId === cashbox.cashboxId}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
                      >
                        <Download size={15} />
                        {downloadingId === cashbox.cashboxId
                          ? "Descargando..."
                          : "PDF"}
                      </button>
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

function BalanceCard({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0B1220] p-4">
      <p className="text-sm text-white/50">{label}</p>
      <p className="mt-2 text-xl font-bold text-white">
        {value == null ? "—" : currency(value)}
      </p>
    </div>
  );
}
