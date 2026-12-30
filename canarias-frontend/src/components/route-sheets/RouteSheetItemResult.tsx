"use client";

import { useEffect, useMemo, useState } from "react";

import {
  RouteSheetItem,
  UpdateRouteSheetItemPayload,
} from "@/types/rotue-sheets/routeSheets.types";
import { PaymentMethod } from "@/types/payments/payment.types";

import { updateRouteSheetItem } from "@/services/route-sheets/routeSheetsItems.service";

import { SaveButton } from "@/components/button/SaveButton";

import {
  formatMoneyInput,
  parseMoneyInput,
} from "@/utils/preload-sale/formatMoneyInput";

import { DangerButton } from "@/components/button/DangerButton";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type FailedVisitReason =
  | "client_absent"
  | "refused_payment"
  | "wrong_address"
  | "other";

interface Props {
  item: RouteSheetItem;

  open: boolean;

  onOpenChange: (open: boolean) => void;

  onSuccess?: () => void;
}

function formatCurrency(value: number | null | undefined) {
  return `$${Number(value ?? 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function RouteSheetItemResult({
  item,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);

  const [collectedAmount, setCollectedAmount] = useState("");

  const [method, setMethod] = useState<PaymentMethod>("cash");

  const [applyTransferSurcharge, setApplyTransferSurcharge] = useState(true);

  const [notes, setNotes] = useState("");

  const [failedVisitReason, setFailedVisitReason] = useState<
    FailedVisitReason | ""
  >("");

  const [productDelivered, setProductDelivered] = useState(false);

  const [paymentReceived, setPaymentReceived] = useState(false);

  const [dniCopyReceived, setDniCopyReceived] = useState(false);

  const [contractReceived, setContractReceived] = useState(false);

  const [utilityBillReceived, setUtilityBillReceived] = useState(false);

  const deliveryDocuments = [
    {
      key: "dni",
      label: "Fotocopia de DNI",
      checked: dniCopyReceived,
      onChange: setDniCopyReceived,
    },
    {
      key: "contract",
      label: "Contrato",
      checked: contractReceived,
      onChange: setContractReceived,
    },
    {
      key: "utilityBill",
      label: "Servicio del domicilio",
      checked: utilityBillReceived,
      onChange: setUtilityBillReceived,
    },
  ];
  const isInstallment = item.itemType === "installment";

  const isDelivery = item.itemType === "delivery";

  const hasInstallment = Boolean(item.installmentId);

  const requiresPayment = isInstallment || (isDelivery && hasInstallment);

  const remainingAmount = Number(
    item.installmentRemainingAmount ?? item.installmentAmount ?? 0,
  );

  const lateInterestAmount = Number(item.lateInterestAmount ?? 0);

  const totalToCollect = Number(
    item.totalToCollect ?? remainingAmount + lateInterestAmount,
  );

  const numericCollectedAmount = Number(collectedAmount || 0);

  const transferSurcharge =
    method === "transfer" && applyTransferSurcharge
      ? Math.round((numericCollectedAmount * 0.21 + Number.EPSILON) * 100) /
        100
      : 0;

  // La cuota 1 se cobra completa en la entrega: el monto queda fijo.
  const isFirstInstallmentDelivery = isDelivery && hasInstallment;

  const amountIsValid =
    !requiresPayment ||
    (numericCollectedAmount > 0 &&
      numericCollectedAmount <= totalToCollect &&
      (!isFirstInstallmentDelivery ||
        Math.round(numericCollectedAmount * 100) ===
          Math.round(totalToCollect * 100)));

  const canComplete = useMemo(() => {
    if (isInstallment) {
      return amountIsValid;
    }

    if (isDelivery) {
      if (!productDelivered) {
        return false;
      }

      if (hasInstallment) {
        return paymentReceived && amountIsValid;
      }

      return true;
    }

    return false;
  }, [
    isInstallment,
    isDelivery,
    hasInstallment,
    productDelivered,
    paymentReceived,
    amountIsValid,
  ]);

  useEffect(() => {
    if (!open) {
      return;
    }

    setCollectedAmount(requiresPayment ? String(totalToCollect) : "");

    setMethod("cash");

    setApplyTransferSurcharge(true);

    setNotes("");

    setFailedVisitReason("");

    setProductDelivered(false);

    setPaymentReceived(false);

    setDniCopyReceived(false);

    setContractReceived(false);

    setUtilityBillReceived(false);
  }, [open, requiresPayment, totalToCollect]);

  async function handleComplete() {
    if (!canComplete) {
      return;
    }

    try {
      setLoading(true);

      const payload: UpdateRouteSheetItemPayload = {
        result: "completed",

        collectedAmount: requiresPayment ? numericCollectedAmount : undefined,

        method: requiresPayment ? method : undefined,

        applyTransferSurcharge:
          requiresPayment && method === "transfer" && applyTransferSurcharge,

        notes: notes.trim() || undefined,

        productDelivered: isDelivery ? productDelivered : undefined,

        paymentReceived:
          isDelivery && hasInstallment ? paymentReceived : undefined,

        dniCopyReceived: isDelivery ? dniCopyReceived : undefined,

        contractReceived: isDelivery ? contractReceived : undefined,

        utilityBillReceived: isDelivery ? utilityBillReceived : undefined,
      };

      await updateRouteSheetItem(item.itemId, payload);

      onOpenChange(false);

      onSuccess?.();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el resultado.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleFailed() {
    if (!failedVisitReason) {
      alert("Debe seleccionar el motivo de la visita fallida.");

      return;
    }

    try {
      setLoading(true);

      const payload: UpdateRouteSheetItemPayload = {
        result: "failed",

        failedVisitReason,

        notes: notes.trim() || undefined,

        productDelivered: isDelivery ? false : undefined,

        paymentReceived: isDelivery ? false : undefined,
      };

      await updateRouteSheetItem(item.itemId, payload);

      onOpenChange(false);

      onSuccess?.();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar la visita fallida.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#111827] shadow-2xl">
        {/* HEADER */}

        <div className="border-b border-white/10 px-6 py-5">
          <h2 className="text-xl font-semibold text-white">
            {isDelivery
              ? hasInstallment
                ? "Registrar entrega + cuota 1"
                : "Registrar entrega"
              : "Registrar cobranza"}
          </h2>

          <p className="mt-1 text-sm text-white/50">
            {item.clientName ?? "Cliente"}
          </p>
        </div>

        <div className="space-y-6 p-6">
          {/* RESUMEN COBRO */}

          {requiresPayment && (
            <section className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-5">
              <h3 className="font-semibold text-white">Detalle del cobro</h3>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-black/20 p-3">
                  <p className="text-xs text-white/40">Capital pendiente</p>

                  <p className="mt-1 font-semibold text-white">
                    {formatCurrency(remainingAmount)}
                  </p>
                </div>

                <div className="rounded-xl bg-black/20 p-3">
                  <p className="text-xs text-white/40">Mora</p>

                  <p
                    className={`mt-1 font-semibold ${
                      lateInterestAmount > 0 ? "text-red-300" : "text-white"
                    }`}
                  >
                    {formatCurrency(lateInterestAmount)}
                  </p>

                  {Number(item.daysLate ?? 0) > 0 && (
                    <p className="mt-1 text-xs text-red-300/70">
                      {item.daysLate}{" "}
                      {Number(item.daysLate) === 1 ? "día" : "días"} de atraso
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                  <p className="text-xs text-white/40">Total a cobrar</p>

                  <p className="mt-1 text-lg font-bold text-emerald-300">
                    {formatCurrency(totalToCollect)}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* ENTREGA */}

          {isDelivery && (
            <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="font-semibold text-white">
                Confirmación de entrega
              </h3>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/10 p-4">
                <input
                  type="checkbox"
                  checked={productDelivered}
                  disabled={loading}
                  onChange={(event) =>
                    setProductDelivered(event.target.checked)
                  }
                  className="h-5 w-5"
                />

                <div>
                  <p className="font-medium text-white">Producto entregado</p>

                  <p className="text-xs text-white/40">
                    Confirmo que el cliente recibió el producto.
                  </p>
                </div>
              </label>

              {hasInstallment && (
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/10 p-4">
                  <input
                    type="checkbox"
                    checked={paymentReceived}
                    disabled={loading}
                    onChange={(event) =>
                      setPaymentReceived(event.target.checked)
                    }
                    className="h-5 w-5"
                  />

                  <div>
                    <p className="font-medium text-white">Dinero recibido</p>

                    <p className="text-xs text-white/40">
                      Confirmo que se recibió el pago de la cuota 1.
                    </p>
                  </div>
                </label>
              )}

              <div className="space-y-3 rounded-xl border border-white/10 bg-black/10 p-4">
                <p className="font-medium text-white">
                  Documentación recibida
                  <span className="ml-2 text-xs font-normal text-white/40">
                    (opcional)
                  </span>
                </p>

                {deliveryDocuments.map((doc) => (
                  <label
                    key={doc.key}
                    className="flex cursor-pointer items-center gap-3 text-white"
                  >
                    <input
                      type="checkbox"
                      checked={doc.checked}
                      disabled={loading}
                      onChange={(event) => doc.onChange(event.target.checked)}
                      className="h-5 w-5"
                    />

                    <span className="text-sm">{doc.label}</span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {requiresPayment && (
            <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
              <label className="block text-sm font-medium text-white/70">
                Método de pago
                <Select
                  value={method}
                  disabled={loading}
                  onValueChange={(value) => {
                    const selectedMethod = value as PaymentMethod;
                    setMethod(selectedMethod);
                    if (selectedMethod === "transfer") {
                      setApplyTransferSurcharge(true);
                    }
                  }}
                >
                  <SelectTrigger className="mt-2 h-12 w-full rounded-2xl bg-[#0B1220]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Efectivo</SelectItem>
                    <SelectItem value="transfer">Transferencia</SelectItem>
                    <SelectItem value="card">Tarjeta</SelectItem>
                    <SelectItem value="check">Cheque</SelectItem>
                    <SelectItem value="mixed">Medio mixto</SelectItem>
                  </SelectContent>
                </Select>
              </label>

              {method === "transfer" && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                  <input
                    type="checkbox"
                    checked={applyTransferSurcharge}
                    disabled={loading}
                    onChange={(event) =>
                      setApplyTransferSurcharge(event.target.checked)
                    }
                    className="mt-1 h-4 w-4 accent-[#F5A300]"
                  />
                  <span className="text-sm text-white/80">
                    Aplicar recargo del 21% por transferencia. No se imputa a
                    la cuota.
                  </span>
                </label>
              )}
            </section>
          )}

          {requiresPayment && (
            <div>
              <label className="mb-2 block text-sm font-medium text-white/70">
                Monto base que se imputa
              </label>

              <input
                type="text"
                inputMode="decimal"
                value={
                  formatMoneyInput(collectedAmount.split(".")[0]) +
                  (collectedAmount.includes(".")
                    ? `,${collectedAmount.split(".")[1]}`
                    : "")
                }
                disabled={loading || isFirstInstallmentDelivery}
                onChange={(event) => {
                  const raw = event.target.value.replace(/[^\d,]/g, "");

                  const [integer, decimals = ""] = raw.split(",");

                  setCollectedAmount(
                    raw.includes(",")
                      ? `${parseMoneyInput(integer) || "0"}.${decimals.slice(0, 2)}`
                      : parseMoneyInput(raw),
                  );
                }}
                className="w-full rounded-2xl border border-white/10 bg-[#0B1220] px-4 py-3 text-white outline-none focus:border-cyan-500/50 disabled:opacity-70"
              />

              <div className="mt-2 flex justify-between gap-4 text-xs">
                <span className="text-white/40">
                  {isFirstInstallmentDelivery
                    ? "La primera cuota debe cobrarse completa en la entrega."
                    : `Máximo: ${formatCurrency(totalToCollect)}`}
                </span>

                {numericCollectedAmount > totalToCollect && (
                  <span className="text-red-300">
                    El monto supera el total pendiente.
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 rounded-xl bg-white/5 p-3 text-sm">
                <span className="text-white/60">
                  Recargo transferencia: {formatCurrency(transferSurcharge)}
                </span>
                <span className="font-semibold text-white">
                  Total recibido:{" "}
                  {formatCurrency(numericCollectedAmount + transferSurcharge)}
                </span>
              </div>
            </div>
          )}

          {/* OBSERVACIÓN */}

          <div>
            <label className="mb-2 block text-sm font-medium text-white/70">
              Observación
            </label>

            <textarea
              value={notes}
              disabled={loading}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              placeholder="Observación opcional..."
              className="w-full rounded-2xl border border-white/10 bg-[#0B1220] p-4 text-white outline-none focus:border-cyan-500/50"
            />
          </div>

          {/* COMPLETAR */}

          <SaveButton
            disabled={loading || !canComplete}
            onClick={handleComplete}
            className="w-full"
          >
            {loading
              ? "Guardando..."
              : isDelivery
                ? hasInstallment
                  ? "Confirmar entrega y cobro"
                  : "Confirmar entrega"
                : "Registrar cobro"}
          </SaveButton>

          {/* VISITA FALLIDA */}

          <section className="border-t border-white/10 pt-6">
            <h3 className="font-semibold text-white">
              ¿No se pudo completar la visita?
            </h3>

            <p className="mt-1 text-sm text-white/50">
              Seleccioná el motivo para dejar registrada la visita.
            </p>

            <div className="mt-4">
              <label className="mb-2 block text-sm text-white/70">Motivo</label>

              <Select
                value={failedVisitReason}
                disabled={loading}
                onValueChange={(value) =>
                  setFailedVisitReason(value as FailedVisitReason)
                }
              >
                <SelectTrigger className="h-12 w-full rounded-2xl bg-[#0B1220]">
                  <SelectValue placeholder="Seleccionar motivo" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="client_absent">Cliente ausente</SelectItem>

                  <SelectItem value="refused_payment">
                    Rechazó el pago
                  </SelectItem>

                  <SelectItem value="wrong_address">
                    Domicilio incorrecto
                  </SelectItem>

                  <SelectItem value="other">Otro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DangerButton
              disabled={loading || !failedVisitReason}
              onClick={handleFailed}
              className="mt-4 w-full"
            >
              Registrar visita fallida
            </DangerButton>
          </section>

          <button
            type="button"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="w-full rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 hover:bg-white/5"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
