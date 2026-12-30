"use client";

import { useCallback, useEffect, useState } from "react";
import {
  attendOverdueAlert,
  getOverdueAlerts,
  OverdueInstallmentAlert,
} from "@/services/overdue-alerts/overdue-alerts.service";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";

const inputClass =
  "h-11 rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300]";
const buttonClass =
  "rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:opacity-50";

function money(value: number | string) {
  return `$${Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function OverdueAlertsPage() {
  const role = useAuthStore((state) => state.activeRole);
  const allowed = [
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
  ].includes(role as StaffRole);
  const [alerts, setAlerts] = useState<OverdueInstallmentAlert[]>([]);
  const [status, setStatus] = useState<"" | "pending" | "attended">("pending");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      setAlerts(await getOverdueAlerts(status || undefined));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las alertas.",
      );
    } finally {
      setLoading(false);
    }
  }, [allowed, status]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  async function markAttended(alert: OverdueInstallmentAlert) {
    try {
      setWorkingId(alert.alertId);
      setError("");
      await attendOverdueAlert(alert.alertId);
      await loadAlerts();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "No se pudo marcar la alerta como atendida.",
      );
    } finally {
      setWorkingId("");
    }
  }

  if (!allowed) {
    return (
      <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-100">
        Las alertas de mora están disponibles para Administración, Gerencia y Super administración.
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Alertas de mora</h1>
          <p className="mt-2 text-white/60">
            Casos generados automáticamente cuando hay dos cuotas consecutivas vencidas e impagas.
          </p>
        </div>
        <label className="space-x-2 text-sm text-white/70">
          Estado
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "" | "pending" | "attended")
            }
            className={`${inputClass} ml-2`}
          >
            <option value="pending">Pendientes</option>
            <option value="attended">Atendidas</option>
            <option value="">Todas</option>
          </select>
        </label>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101927]">
        {loading ? (
          <p className="p-6 text-white/60">Cargando alertas...</p>
        ) : alerts.length === 0 ? (
          <p className="p-6 text-white/50">No hay alertas para el estado seleccionado.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {alerts.map((alert) => (
              <article key={alert.alertId} className="flex flex-wrap items-center justify-between gap-5 p-5">
                <div className="space-y-1">
                  <h2 className="font-semibold text-white">
                    {`${alert.client?.name ?? "Cliente"} ${alert.client?.surname ?? ""}`.trim()}
                    <span className="ml-2 text-sm font-normal text-white/45">
                      · Venta {alert.saleId.slice(0, 8)}
                    </span>
                  </h2>
                  <p className="text-sm text-white/65">
                    Cuotas {alert.firstInstallment.installmentNumber} y {alert.secondInstallment.installmentNumber}:
                    {" "}{money(alert.firstInstallment.remainingAmount)} + {money(alert.secondInstallment.remainingAmount)}
                  </p>
                  <p className="text-xs text-white/40">
                    Vencimientos: {new Date(alert.firstInstallment.dueDate).toLocaleDateString("es-AR")} y {new Date(alert.secondInstallment.dueDate).toLocaleDateString("es-AR")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs ${alert.status === "pending" ? "bg-amber-400/10 text-amber-200" : "bg-emerald-400/10 text-emerald-200"}`}>
                    {alert.status === "pending" ? "Pendiente de atención" : "Atendida"}
                  </span>
                  {alert.status === "pending" && (
                    <button
                      type="button"
                      disabled={workingId === alert.alertId}
                      onClick={() => void markAttended(alert)}
                      className={buttonClass}
                    >
                      {workingId === alert.alertId ? "Guardando..." : "Marcar atendida"}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
