"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { getCashboxes } from "@/services/cashbox/cashbox.service";
import { createCashTransfer } from "@/services/cash-movements/cash-movements.service";
import {
  createFinancialAccount,
  FinancialAccount,
  FinancialAccountType,
  getFinancialAccountSummary,
  updateFinancialAccount,
} from "@/services/financial-accounts/financial-accounts.service";
import { Cashbox } from "@/types/cashbox/cashbox.types";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";
const typeLabels: Record<FinancialAccountType, string> = {
  cash: "Efectivo",
  bank: "Cuenta bancaria",
  digital: "Billetera digital",
  fund: "Fondo de gestión",
};

function money(value: number | string) {
  return `$${Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function FinancialAccountsPage() {
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [cashbox, setCashbox] = useState<Cashbox | null>(null);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [accountForm, setAccountForm] = useState({
    name: "",
    type: "cash" as FinancialAccountType,
  });
  const [transferForm, setTransferForm] = useState({
    sourceAccountId: "",
    destinationAccountId: "",
    amount: "",
    concept: "",
    idempotencyKey: "",
  });

  function updateTransferForm(
    patch: Partial<typeof transferForm>,
  ) {
    setTransferForm((current) => ({
      ...current,
      ...patch,
      idempotencyKey: crypto.randomUUID(),
    }));
  }

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [summary, cashboxes] = await Promise.all([
        getFinancialAccountSummary(),
        getCashboxes(),
      ]);
      setAccounts(summary.accounts);
      setTotalBalance(summary.totalBalance);
      setCashbox(cashboxes.find((row) => row.status === "open") ?? null);
      setTransferForm((current) => {
        const active = summary.accounts.filter((account) => account.isActive);
        const sourceAccountId =
          active.find((account) => account.accountId === current.sourceAccountId)
            ?.accountId ??
          active[0]?.accountId ??
          "";
        const destinationAccountId =
          active.find(
            (account) =>
              account.accountId === current.destinationAccountId &&
              account.accountId !== sourceAccountId,
          )?.accountId ??
          active.find((account) => account.accountId !== sourceAccountId)
            ?.accountId ??
          "";
        return {
          ...current,
          sourceAccountId,
          destinationAccountId,
        };
      });
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las cuentas financieras.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      setNotice("");
      await createFinancialAccount({
        name: accountForm.name.trim(),
        type: accountForm.type,
      });
      setAccountForm({ name: "", type: "cash" });
      setNotice("Cuenta financiera creada con saldo inicial cero.");
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo crear la cuenta.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleAccount(account: FinancialAccount) {
    try {
      setSaving(true);
      setError("");
      setNotice("");
      await updateFinancialAccount(account.accountId, !account.isActive);
      setNotice(
        account.isActive ? "Cuenta desactivada." : "Cuenta activada.",
      );
      await loadData();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "No se pudo actualizar la cuenta.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cashbox) {
      setError("Para transferir fondos debe haber una caja abierta.");
      return;
    }
    const amount = Number(transferForm.amount);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !transferForm.sourceAccountId ||
      !transferForm.destinationAccountId ||
      transferForm.sourceAccountId === transferForm.destinationAccountId
    ) {
      setError("Completá cuentas de origen/destino diferentes y un importe válido.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const idempotencyKey =
        transferForm.idempotencyKey || crypto.randomUUID();
      setTransferForm((current) => ({ ...current, idempotencyKey }));
      await createCashTransfer({
        cashboxId: cashbox.cashboxId,
        sourceAccountId: transferForm.sourceAccountId,
        destinationAccountId: transferForm.destinationAccountId,
        amount,
        concept: transferForm.concept.trim(),
        idempotencyKey,
      });
      setTransferForm((current) => ({
        ...current,
        amount: "",
        concept: "",
        idempotencyKey: "",
      }));
      setNotice("Transferencia registrada. El total de caja no se modifica.");
      await loadData();
    } catch (transferError) {
      setError(
        transferError instanceof Error
          ? transferError.message
          : "No se pudo registrar la transferencia.",
      );
    } finally {
      setSaving(false);
    }
  }

  const activeAccounts = accounts.filter((account) => account.isActive);

  return (
    <div className="space-y-7">
      <header>
        <h1 className="text-3xl font-bold text-white">Cuentas financieras</h1>
        <p className="mt-2 text-white/60">
          Administrá dónde está distribuido el dinero de la sociedad. Los saldos se calculan en backend.
        </p>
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

      <section className="rounded-2xl border border-[#F5A300]/20 bg-[#F5A300]/5 p-5">
        <p className="text-sm text-white/55">Saldo total de caja</p>
        <p className="mt-2 text-3xl font-bold text-white">
          {loading ? "Cargando..." : money(totalBalance)}
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        <div className="border-b border-white/10 p-5">
          <h2 className="text-xl font-semibold text-white">Cuentas de la sociedad</h2>
        </div>
        {loading ? (
          <p className="p-5 text-white/60">Cargando cuentas...</p>
        ) : accounts.length === 0 ? (
          <p className="p-5 text-white/50">Todavía no se configuraron cuentas financieras.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {accounts.map((account) => (
              <div key={account.accountId} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold text-white">{account.name}</p>
                  <p className="mt-1 text-sm text-white/50">
                    {typeLabels[account.type]} · {account.isActive ? "Activa" : "Inactiva"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <strong className="text-white">{money(account.balance)}</strong>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void toggleAccount(account)}
                    className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50"
                  >
                    {account.isActive ? "Desactivar" : "Activar"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <form onSubmit={submitAccount} className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
          <div>
            <h2 className="text-xl font-semibold text-white">Agregar cuenta</h2>
            <p className="mt-1 text-sm text-white/50">
              Las cuentas nuevas comienzan en cero; los ingresos se registran como movimientos trazables.
            </p>
          </div>
          <label className="block space-y-1.5 text-sm text-white/70">
            Nombre
            <input
              required
              maxLength={100}
              value={accountForm.name}
              onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5 text-sm text-white/70">
            Tipo / finalidad
            <select
              value={accountForm.type}
              onChange={(event) =>
                setAccountForm({
                  ...accountForm,
                  type: event.target.value as FinancialAccountType,
                })
              }
              className={inputClass}
            >
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? "Guardando..." : "Crear cuenta"}
          </button>
        </form>

        <form onSubmit={submitTransfer} className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
          <div>
            <h2 className="text-xl font-semibold text-white">Transferir entre cuentas</h2>
            <p className="mt-1 text-sm text-white/50">
              El origen debe tener saldo suficiente. La transferencia no altera el total de la sociedad.
            </p>
          </div>
          {!cashbox && (
            <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-100">
              Abrí una caja antes de realizar transferencias.
            </p>
          )}
          <label className="block space-y-1.5 text-sm text-white/70">
            Cuenta de origen
            <select
              required
              value={transferForm.sourceAccountId}
              onChange={(event) => updateTransferForm({ sourceAccountId: event.target.value })}
              className={inputClass}
            >
              <option value="">Seleccionar</option>
              {activeAccounts.map((account) => (
                <option key={account.accountId} value={account.accountId}>
                  {account.name} · {money(account.balance)}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm text-white/70">
            Cuenta de destino
            <select
              required
              value={transferForm.destinationAccountId}
              onChange={(event) => updateTransferForm({ destinationAccountId: event.target.value })}
              className={inputClass}
            >
              <option value="">Seleccionar</option>
              {activeAccounts.map((account) => (
                <option key={account.accountId} value={account.accountId}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm text-white/70">
              Importe
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={transferForm.amount}
                onChange={(event) => updateTransferForm({ amount: event.target.value })}
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Concepto
              <input
                required
                maxLength={200}
                value={transferForm.concept}
                onChange={(event) => updateTransferForm({ concept: event.target.value })}
                className={inputClass}
              />
            </label>
          </div>
          <button type="submit" disabled={saving || !cashbox || activeAccounts.length < 2} className={buttonClass}>
            {saving ? "Procesando..." : "Registrar transferencia"}
          </button>
        </form>
      </section>
    </div>
  );
}
