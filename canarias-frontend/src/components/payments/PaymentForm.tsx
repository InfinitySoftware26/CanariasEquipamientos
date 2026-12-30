"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPayment } from "@/services/payments/payments.service";
import {
  CreatePaymentPayload,
  PaymentMethod,
} from "@/types/payments/payment.types";

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Efectivo" },
  { value: "transfer", label: "Transferencia" },
  { value: "card", label: "Tarjeta" },
  { value: "check", label: "Cheque" },
  { value: "mixed", label: "Medio mixto" },
];

export function PaymentForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    saleId: "",
    clientId: "",
    amount: "",
    method: "cash" as PaymentMethod,
    installmentId: "",
    notes: "",
  });
  const [applyTransferSurcharge, setApplyTransferSurcharge] = useState(true);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const set = (key: keyof typeof form, value: string) =>
    setForm((x) => ({ ...x, [key]: value }));
  const baseAmount = Number(form.amount) || 0;
  const transferSurcharge =
    form.method === "transfer" && applyTransferSurcharge
      ? Math.round((baseAmount * 0.21 + Number.EPSILON) * 100) / 100
      : 0;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amount = Number(form.amount);
    if (!form.saleId.trim() || !form.clientId.trim()) {
      setError("Ingresá la venta y el cliente.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("El monto debe ser mayor a cero.");
      return;
    }
    const payload: CreatePaymentPayload = {
      saleId: form.saleId.trim(),
      clientId: form.clientId.trim(),
      amount,
      method: form.method,
      applyTransferSurcharge:
        form.method === "transfer" && applyTransferSurcharge,
    };
    if (form.installmentId.trim())
      payload.installmentId = form.installmentId.trim();
    if (form.notes.trim()) payload.notes = form.notes.trim();
    try {
      setLoading(true);
      await createPayment(payload);
      router.push("/payments");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo registrar el pago");
    } finally {
      setLoading(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="space-y-6 rounded-3xl border border-white/10 bg-[#0E1726] p-6 sm:p-8"
    >
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm text-white/70">
            ID de venta
          </label>
          <input
            required
            value={form.saleId}
            onChange={(e) => set("saleId", e.target.value)}
            placeholder="UUID de la venta"
            className="w-full rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">
            ID de cliente
          </label>
          <input
            required
            value={form.clientId}
            onChange={(e) => set("clientId", e.target.value)}
            placeholder="UUID del cliente"
            className="w-full rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">
            Monto base del pago
          </label>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
            placeholder="0,00"
            className="w-full rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          />
        </div>
        {form.method === "transfer" && (
          <div className="md:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <input
                type="checkbox"
                checked={applyTransferSurcharge}
                onChange={(event) =>
                  setApplyTransferSurcharge(event.target.checked)
                }
                className="mt-1 h-4 w-4 accent-[#F5A300]"
              />
              <span className="text-sm text-white/80">
                Aplicar recargo del 21% por transferencia. El recargo no se
                imputa a la cuota.
              </span>
            </label>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-white/60">
              <span>Recargo: ${transferSurcharge.toLocaleString("es-AR")}</span>
              <span className="font-semibold text-white">
                Total recibido: $
                {(baseAmount + transferSurcharge).toLocaleString("es-AR")}
              </span>
            </div>
          </div>
        )}
        <div>
          <label className="mb-2 block text-sm text-white/70">
            Método de pago
          </label>
          <select
            value={form.method}
            onChange={(e) => {
              const method = e.target.value as PaymentMethod;
              set("method", method);
              if (method === "transfer") setApplyTransferSurcharge(true);
            }}
            className="w-full rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          >
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="mb-2 block text-sm text-white/70">
            ID de cuota <span className="text-white/40">(opcional)</span>
          </label>
          <input
            value={form.installmentId}
            onChange={(e) => set("installmentId", e.target.value)}
            placeholder="Si se completa, se imputa automáticamente"
            className="w-full rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-2 block text-sm text-white/70">
            Observaciones
          </label>
          <textarea
            rows={4}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            className="w-full resize-none rounded-xl bg-slate-900 p-3 text-white outline-none ring-1 ring-white/10 focus:ring-[#F5A300]"
          />
        </div>
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-white/10 px-5 py-3 font-medium text-white"
        >
          Cancelar
        </button>
        <button
          disabled={loading}
          className="rounded-xl bg-[#F5A300] px-5 py-3 font-semibold text-black disabled:opacity-50"
        >
          {loading ? "Registrando..." : "Registrar pago"}
        </button>
      </div>
    </form>
  );
}
