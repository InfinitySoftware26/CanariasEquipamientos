"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Download, Plus, RefreshCw } from "lucide-react";

import { getPayments } from "@/services/payments/payments.service";
import {
  createReceipt,
  downloadReceiptPdf,
  getReceipts,
} from "@/services/receipts/receipts.service";
import { getSupplierPayments } from "@/services/supplier-payments/supplier-payments.service";
import { Payment } from "@/types/payments/payment.types";
import { Receipt } from "@/types/receipts/receipt.types";
import { SupplierPayment } from "@/types/supplier-payments/supplier-payment.types";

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

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [supplierPayments, setSupplierPayments] = useState<SupplierPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [sourceType, setSourceType] = useState<"customer" | "supplier">(
    "customer",
  );
  const [sourceId, setSourceId] = useState("");
  const [amount, setAmount] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const sourceOptions = useMemo(() => {
    if (sourceType === "customer") {
      return payments.flatMap((payment) => {
        const alreadyIssued = receipts
          .filter((receipt) => receipt.paymentId === payment.paymentId)
          .reduce((sum, receipt) => sum + Number(receipt.amount), 0);
        const remaining =
          Number(payment.totalReceived ?? payment.amount) - alreadyIssued;
        return remaining > 0
          ? [
              {
                id: payment.paymentId,
                label: `${dateTime(payment.paymentDate)} · Disponible ${currency(remaining)} · ${payment.saleId}`,
                amount: remaining,
              },
            ]
          : [];
      });
    }
    return supplierPayments.flatMap((payment) => {
      const alreadyIssued = receipts
        .filter(
          (receipt) => receipt.supplierPaymentId === payment.supplierPaymentId,
        )
        .reduce((sum, receipt) => sum + Number(receipt.amount), 0);
      const remaining = Number(payment.amount) - alreadyIssued;
      return remaining > 0
        ? [
            {
              id: payment.supplierPaymentId,
              label: `${dateTime(payment.paymentDate)} · Disponible ${currency(remaining)} · ${payment.supplierId}`,
              amount: remaining,
            },
          ]
        : [];
    });
  }, [payments, receipts, sourceType, supplierPayments]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [receiptData, paymentData, supplierPaymentData] = await Promise.all([
        getReceipts(),
        getPayments(),
        getSupplierPayments(),
      ]);
      setReceipts(receiptData);
      setPayments(paymentData);
      setSupplierPayments(supplierPaymentData);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los recibos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function chooseSourceType(value: "customer" | "supplier") {
    setSourceType(value);
    setSourceId("");
    setAmount("");
  }

  function chooseSource(value: string) {
    setSourceId(value);
    const option = sourceOptions.find((source) => source.id === value);
    setAmount(option ? String(option.amount) : "");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!sourceId) {
      setError("Seleccioná el pago asociado al recibo.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("El importe debe ser mayor a cero.");
      return;
    }
    const availableAmount = sourceOptions.find(
      (source) => source.id === sourceId,
    )?.amount;
    if (availableAmount === undefined || numericAmount > availableAmount) {
      setError("El importe supera el saldo disponible para emitir recibo.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      await createReceipt({
        ...(sourceType === "customer"
          ? { paymentId: sourceId }
          : { supplierPaymentId: sourceId }),
        amount: numericAmount,
      });
      setFormOpen(false);
      setSourceId("");
      setAmount("");
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo emitir el recibo.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function download(receipt: Receipt) {
    try {
      setDownloadingId(receipt.receiptId);
      setError("");
      await downloadReceiptPdf(receipt);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "No se pudo descargar el recibo.",
      );
    } finally {
      setDownloadingId("");
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Recibos</h1>
          <p className="mt-2 text-white/60">
            Emití comprobantes asociados a pagos de clientes o proveedores.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => {
              setFormOpen(true);
              setError("");
            }}
            disabled={payments.length + supplierPayments.length === 0}
            className={buttonClass}
          >
            <Plus size={18} />
            Emitir recibo
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-[#F5A300]/20 bg-[#F5A300]/5 px-4 py-3 text-sm text-white/70">
        El número de recibo lo asigna el backend. Cada comprobante debe
        vincularse a un pago ya registrado; la opción no sustituye el registro
        del pago ni genera un cobro.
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
            <h2 className="text-xl font-semibold text-white">Emitir recibo</h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-sm text-white/60 hover:text-white"
            >
              Cancelar
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm text-white/70">
              Tipo de pago
              <select
                value={sourceType}
                onChange={(event) =>
                  chooseSourceType(event.target.value as "customer" | "supplier")
                }
                className={inputClass}
              >
                <option value="customer">Pago de cliente</option>
                <option value="supplier">Pago a proveedor</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm text-white/70 sm:col-span-2">
              Pago asociado
              <select
                required
                value={sourceId}
                onChange={(event) => chooseSource(event.target.value)}
                className={inputClass}
              >
                <option value="">Seleccionar pago</option>
                {sourceOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Importe del recibo
              <input
                required
                min="0.01"
                step="0.01"
                type="number"
                value={amount}
                max={sourceOptions.find((source) => source.id === sourceId)?.amount}
                onChange={(event) => setAmount(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? "Emitiendo..." : "Emitir recibo"}
          </button>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        {loading ? (
          <p className="p-6 text-white/60">Cargando recibos...</p>
        ) : receipts.length === 0 ? (
          <p className="p-6 text-center text-white/50">
            No hay recibos emitidos.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-white/[0.03] text-white/50">
                <tr>
                  <th className="px-5 py-3 font-medium">Número</th>
                  <th className="px-5 py-3 font-medium">Emitido</th>
                  <th className="px-5 py-3 font-medium">Origen</th>
                  <th className="px-5 py-3 font-medium">Cuenta financiera</th>
                  <th className="px-5 py-3 text-right font-medium">Importe</th>
                  <th className="px-5 py-3 text-right font-medium">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/80">
                {receipts.map((receipt) => (
                  <tr key={receipt.receiptId}>
                    <td className="px-5 py-3 font-semibold text-white">
                      {receipt.receiptNumber}
                    </td>
                    <td className="px-5 py-3">{dateTime(receipt.issuedAt)}</td>
                    <td className="px-5 py-3">
                      {receipt.paymentId
                        ? "Pago de cliente"
                        : receipt.supplierPaymentId
                          ? "Pago a proveedor"
                          : "Sin origen"}
                    </td>
                    <td className="px-5 py-3">{receipt.accountName ?? "—"}</td>
                    <td className="px-5 py-3 text-right">{currency(receipt.amount)}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void download(receipt)}
                        disabled={downloadingId === receipt.receiptId}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
                      >
                        <Download size={15} />
                        {downloadingId === receipt.receiptId
                          ? "Descargando..."
                          : "Descargar"}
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
