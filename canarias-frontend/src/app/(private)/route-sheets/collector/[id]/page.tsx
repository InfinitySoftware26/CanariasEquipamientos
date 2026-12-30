"use client";

import { useMemo, useState } from "react";

import { useParams } from "next/navigation";

import {
  CheckCircle2,
  Clock3,
  DollarSign,
  FileText,
  XCircle,
} from "lucide-react";

import { useRouteSheet } from "@/hooks/route-sheets/useRouteSheet";

import { useUpdateRouteSheetStatus } from "@/hooks/route-sheets/useUpdateRouteSheetStatus";

import { updateRouteSheetStatus } from "@/services/route-sheets/routeSheets.service";

import { RouteSheetItemCard } from "@/components/route-sheets/RouteSheetItemCard";

import { RouteSheetItemResult } from "@/components/route-sheets/RouteSheetItemResult";
import { RouteSheetPdfDownload } from "@/components/route-sheets/RouteSheetPdfDownload";

import {
  RouteSheetItem,
  RouteSheetItemResult as RouteSheetItemResultEnum,
} from "@/types/rotue-sheets/routeSheets.types";

export default function CollectorRouteSheetDetailPage() {
  const params = useParams<{
    id: string;
  }>();

  const routeSheetId = params.id;

  const [selectedItem, setSelectedItem] = useState<RouteSheetItem | null>(null);

  const [closingRoute, setClosingRoute] = useState(false);

  const [closeError, setCloseError] = useState("");

  const [startingRoute, setStartingRoute] = useState(false);

  const [startError, setStartError] = useState("");

  const {
    routeSheet,
    loading: loadingSheet,
    error: sheetError,
    reload: reloadSheet,
  } = useRouteSheet(routeSheetId);

  const { loading: updatingStatus } = useUpdateRouteSheetStatus();

  /**
   * /route-sheets/:id devuelve
   * directamente la hoja con sus items
   * enriquecidos.
   *
   * No usamos useRouteSheetItems()
   * para evitar perder:
   *
   * - cliente
   * - venta
   * - mora
   * - saldo
   * - totalToCollect
   * - productos
   */
  const items = useMemo<RouteSheetItem[]>(() => {
    if (!routeSheet?.items) {
      return [];
    }

    return routeSheet.items;
  }, [routeSheet]);

  // ============================================================
  // REPORTE
  // ============================================================

  const report = useMemo(() => {
    const completed = items.filter(
      (item) => item.result === RouteSheetItemResultEnum.COMPLETED,
    );

    const failed = items.filter(
      (item) => item.result === RouteSheetItemResultEnum.FAILED,
    );

    const pending = items.filter(
      (item) => item.result === RouteSheetItemResultEnum.PENDING,
    );

    /**
     * IMPORTANTE
     *
     * Sumamos collectedAmount
     * independientemente del tipo.
     *
     * Esto incluye:
     *
     * INSTALLMENT
     * → cuotas 2+
     *
     * DELIVERY
     * → cuota 1 cobrada
     *   durante la entrega.
     */
    const totalCollected = completed.reduce((total, item) => {
      return total + Number(item.collectedAmount ?? 0);
    }, 0);

    return {
      total: items.length,

      completed,

      failed,

      pending,

      totalCollected,
    };
  }, [items]);

  /**
   * La ruta puede cerrarse
   * solamente cuando:
   *
   * - tiene items
   * - no quedan visitas pendientes
   */
  const canCompleteRoute = items.length > 0 && report.pending.length === 0;

  // ============================================================
  // VALIDACIONES DE CARGA
  // ============================================================

  if (!routeSheetId) {
    return <div className="p-6 text-red-400">ID de hoja de ruta inválido.</div>;
  }

  if (loadingSheet) {
    return <div className="p-6 text-white">Cargando hoja de ruta...</div>;
  }

  if (sheetError || !routeSheet) {
    return (
      <div className="p-6 text-red-400">No se pudo cargar la hoja de ruta.</div>
    );
  }

  // ============================================================
  // INICIAR RECORRIDO
  // ============================================================

  async function handleStartRoute() {
    try {
      setStartingRoute(true);

      setStartError("");

      await updateRouteSheetStatus(routeSheetId, {
        status: "in_progress",
      });

      await reloadSheet();
    } catch (error) {
      console.error(error);

      setStartError(
        error instanceof Error
          ? error.message
          : "No se pudo iniciar la hoja de ruta.",
      );
    } finally {
      setStartingRoute(false);
    }
  }

  // ============================================================
  // FINALIZAR RECORRIDO
  // ============================================================

  async function handleCompleteRoute() {
    if (!canCompleteRoute) {
      return;
    }

    try {
      setClosingRoute(true);

      setCloseError("");

      await updateRouteSheetStatus(routeSheetId, {
        status: "completed",
      });

      await reloadSheet();
    } catch (error) {
      console.error(error);

      setCloseError(
        error instanceof Error
          ? error.message
          : "No se pudo completar la hoja de ruta.",
      );
    } finally {
      setClosingRoute(false);
    }
  }

  // ============================================================
  // ESTADOS
  // ============================================================

  const isRouteCompleted = routeSheet.status === "completed";

  const isRouteCancelled = routeSheet.status === "cancelled";

  const isRoutePending = routeSheet.status === "pending";

  const isRouteInProgress = routeSheet.status === "in_progress";

  // ============================================================
  // HOJA PENDIENTE
  // ============================================================

  if (isRoutePending) {
    return (
      <div className="space-y-8">
        <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#10254A] via-[#16315F] to-[#21457A] p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm text-white/50">Hoja de ruta</p>

              <h1 className="mt-1 text-3xl font-bold text-white">
                Recorrido del día
              </h1>
            </div>

            <div className="flex flex-col items-start gap-3 md:items-end">
              <span className="inline-flex w-fit rounded-full bg-yellow-500/15 px-4 py-2 text-sm font-semibold text-yellow-300">
                Pendiente de iniciar
              </span>
              <RouteSheetPdfDownload routeSheetId={routeSheet.routeSheetId} />
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-xs text-white/40">Fecha</p>

              <p className="mt-1 text-white">{routeSheet.routeDate}</p>
            </div>

            <div>
              <p className="text-xs text-white/40">Zona</p>

              <p className="mt-1 text-white">
                {routeSheet.zoneName || "No disponible"}
              </p>
            </div>

            <div>
              <p className="text-xs text-white/40">Estado</p>

              <p className="mt-1 text-white">Pendiente</p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#101927] p-8">
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">
                Iniciar recorrido
              </h2>

              <p className="mt-2 text-white/60">
                Presioná el botón para comenzar el recorrido del día.
              </p>
            </div>

            {startError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                {startError}
              </div>
            )}

            <button
              type="button"
              disabled={startingRoute}
              onClick={handleStartRoute}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 size={20} />

              {startingRoute ? "Iniciando..." : "Iniciar recorrido"}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================
  // HOJA EN CURSO / COMPLETADA
  // ============================================================

  return (
    <div className="space-y-8">
      {/* HEADER */}

      <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#10254A] via-[#16315F] to-[#21457A] p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm text-white/50">Hoja de ruta</p>

            <h1 className="mt-1 text-3xl font-bold text-white">
              Recorrido del día
            </h1>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <span
              className={`
              inline-flex
              w-fit
              rounded-full
              px-4
              py-2
              text-sm
              font-semibold
              ${
                isRouteCompleted
                  ? "bg-emerald-500/15 text-emerald-400"
                  : isRouteCancelled
                    ? "bg-red-500/15 text-red-400"
                    : "bg-yellow-500/15 text-yellow-300"
              }
              `}
            >
              {isRouteCompleted
                ? "Ruta finalizada"
                : isRouteCancelled
                  ? "Ruta cancelada"
                  : "Ruta en curso"}
            </span>
            <RouteSheetPdfDownload routeSheetId={routeSheet.routeSheetId} />
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-xs text-white/40">Fecha</p>

            <p className="mt-1 text-white">{routeSheet.routeDate}</p>
          </div>

          <div>
            <p className="text-xs text-white/40">Zona</p>

            <p className="mt-1 text-white">
              {routeSheet.zoneName || "No disponible"}
            </p>
          </div>

          <div>
            <p className="text-xs text-white/40">Estado</p>

            <p className="mt-1 text-white">
              {formatRouteStatus(routeSheet.status)}
            </p>
          </div>
        </div>
      </section>

      {/* RESUMEN */}

      <section>
        <div className="mb-4 flex items-center gap-2">
          <FileText size={20} className="text-cyan-400" />

          <h2 className="text-xl font-semibold text-white">
            Resumen de la ruta
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SummaryCard
            icon={<FileText size={20} />}
            label="Total visitas"
            value={report.total}
          />

          <SummaryCard
            icon={<CheckCircle2 size={20} />}
            label="Completadas"
            value={report.completed.length}
          />

          <SummaryCard
            icon={<XCircle size={20} />}
            label="Fallidas"
            value={report.failed.length}
          />

          <SummaryCard
            icon={<Clock3 size={20} />}
            label="Pendientes"
            value={report.pending.length}
          />

          <SummaryCard
            icon={<DollarSign size={20} />}
            label="Total cobrado"
            value={`$${report.totalCollected.toLocaleString("es-AR", {
              minimumFractionDigits: 2,

              maximumFractionDigits: 2,
            })}`}
          />
        </div>
      </section>

      {/* FINALIZAR HOJA */}

      {isRouteInProgress && !isRouteCompleted && !isRouteCancelled && (
        <section className="rounded-3xl border border-white/10 bg-[#101927] p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Finalizar hoja de ruta
              </h2>

              {canCompleteRoute ? (
                <p className="mt-1 text-sm text-emerald-400">
                  Todas las visitas fueron procesadas. La ruta puede
                  finalizarse.
                </p>
              ) : (
                <p className="mt-1 text-sm text-yellow-300">
                  Todavía quedan {report.pending.length} visita
                  {report.pending.length === 1 ? "" : "s"} pendiente
                  {report.pending.length === 1 ? "" : "s"}.
                </p>
              )}

              {closeError && (
                <p className="mt-2 text-sm text-red-400">{closeError}</p>
              )}
            </div>

            <button
              type="button"
              disabled={!canCompleteRoute || closingRoute || updatingStatus}
              onClick={handleCompleteRoute}
              className="
                  inline-flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-emerald-500
                  px-5
                  py-3
                  font-semibold
                  text-white
                  transition
                  hover:bg-emerald-400
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
            >
              <CheckCircle2 size={18} />

              {closingRoute ? "Finalizando..." : "Marcar ruta como completa"}
            </button>
          </div>
        </section>
      )}

      {/* REPORTE FINAL */}

      {isRouteCompleted && (
        <section className="space-y-5 rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-6">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Reporte final de la ruta
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Resultado de todas las visitas realizadas durante el recorrido.
            </p>
          </div>

          {/* COMPLETADAS */}

          <div className="rounded-2xl border border-white/10 bg-[#101927] p-5">
            <div className="mb-4 flex items-center gap-2">
              <CheckCircle2 size={20} className="text-emerald-400" />

              <h3 className="font-semibold text-white">
                Ventas / visitas completadas
              </h3>

              <span className="ml-auto rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                {report.completed.length}
              </span>
            </div>

            {report.completed.length === 0 ? (
              <p className="text-sm text-white/40">
                No hubo visitas completadas.
              </p>
            ) : (
              <div className="space-y-3">
                {report.completed.map((item) => (
                  <ReportItem key={item.itemId} item={item} type="completed" />
                ))}
              </div>
            )}
          </div>

          {/* FALLIDAS */}

          <div className="rounded-2xl border border-white/10 bg-[#101927] p-5">
            <div className="mb-4 flex items-center gap-2">
              <XCircle size={20} className="text-red-400" />

              <h3 className="font-semibold text-white">
                Ventas / visitas fallidas
              </h3>

              <span className="ml-auto rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-400">
                {report.failed.length}
              </span>
            </div>

            {report.failed.length === 0 ? (
              <p className="text-sm text-emerald-400">
                No hubo visitas fallidas.
              </p>
            ) : (
              <div className="space-y-3">
                {report.failed.map((item) => (
                  <ReportItem key={item.itemId} item={item} type="failed" />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* RECORRIDO */}

      {isRouteInProgress && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Recorrido del día
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Gestioná cada visita desde su tarjeta.
            </p>
          </div>

          {items.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white/60">
              No hay visitas en esta hoja de ruta.
            </div>
          )}

          <div className="grid gap-5">
            {items.map((item) => (
              <RouteSheetItemCard
                key={item.itemId}
                item={item}
                onAction={() => setSelectedItem(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* MODAL */}

      {selectedItem && (
        <RouteSheetItemResult
          item={selectedItem}
          open={Boolean(selectedItem)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedItem(null);
            }
          }}
          onSuccess={async () => {
            setSelectedItem(null);

            await reloadSheet();
          }}
        />
      )}
    </div>
  );
}

// ============================================================
// SUMMARY CARD
// ============================================================

interface SummaryCardProps {
  icon: React.ReactNode;

  label: string;

  value: string | number;
}

function SummaryCard({ icon, label, value }: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#101927] p-4">
      <div className="flex items-center gap-2 text-cyan-400">
        {icon}

        <span className="text-xs text-white/50">{label}</span>
      </div>

      <p className="mt-3 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

// ============================================================
// REPORT ITEM
// ============================================================

interface ReportItemProps {
  item: RouteSheetItem;

  type: "completed" | "failed";
}

function ReportItem({ item, type }: ReportItemProps) {
  const amount =
    item.collectedAmount !== null && item.collectedAmount !== undefined
      ? Number(item.collectedAmount)
      : 0;

  const isDelivery = item.itemType === "delivery";

  const hasInstallment = Boolean(item.installmentId);

  const itemLabel =
    item.itemType === "installment"
      ? "Cobranza de cuota"
      : isDelivery && hasInstallment
        ? "Entrega + cuota 1"
        : "Entrega";

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-semibold text-white">
            {item.clientName || "Cliente no disponible"}
          </p>

          <p className="mt-1 text-xs text-white/40">
            DNI: {item.clientDocumentNumber || "No disponible"}
          </p>

          <p className="mt-1 text-xs text-white/40">{itemLabel}</p>
        </div>

        {type === "completed" && amount > 0 && (
          <div className="text-left md:text-right">
            <p className="text-xs text-white/40">Cobrado</p>

            <p className="text-lg font-bold text-emerald-400">
              $
              {amount.toLocaleString("es-AR", {
                minimumFractionDigits: 2,

                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 grid gap-2 text-sm md:grid-cols-2">
        {item.installmentAmount !== null &&
          item.installmentAmount !== undefined && (
            <p className="text-white/60">
              Cuota prevista:{" "}
              <span className="text-white">
                $
                {Number(item.installmentAmount).toLocaleString("es-AR", {
                  minimumFractionDigits: 2,

                  maximumFractionDigits: 2,
                })}
              </span>
            </p>
          )}

        {item.totalToCollect !== null &&
          item.totalToCollect !== undefined &&
          type === "completed" && (
            <p className="text-white/60">
              Total previsto:{" "}
              <span className="text-white">
                $
                {Number(item.totalToCollect).toLocaleString("es-AR", {
                  minimumFractionDigits: 2,

                  maximumFractionDigits: 2,
                })}
              </span>
            </p>
          )}

        {item.lateInterestAmount !== null &&
          item.lateInterestAmount !== undefined &&
          Number(item.lateInterestAmount) > 0 && (
            <p className="text-white/60">
              Mora:{" "}
              <span className="text-red-300">
                $
                {Number(item.lateInterestAmount).toLocaleString("es-AR", {
                  minimumFractionDigits: 2,

                  maximumFractionDigits: 2,
                })}
              </span>
            </p>
          )}

        {item.visitedAt && (
          <p className="text-white/60">
            Visitado:{" "}
            <span className="text-white">
              {new Date(item.visitedAt).toLocaleString("es-AR")}
            </span>
          </p>
        )}
      </div>

      {item.notes && (
        <div
          className={`
            mt-3
            rounded-lg
            px-3
            py-2
            text-sm
            ${
              type === "failed"
                ? "bg-red-500/10 text-red-300"
                : "bg-white/5 text-white/60"
            }
          `}
        >
          <span className="font-medium">Observación:</span> {item.notes}
        </div>
      )}
    </div>
  );
}

// ============================================================
// FORMAT STATUS
// ============================================================

function formatRouteStatus(status: string) {
  switch (status) {
    case "pending":
      return "Pendiente";

    case "in_progress":
      return "En curso";

    case "completed":
      return "Completada";

    case "cancelled":
      return "Cancelada";

    default:
      return status;
  }
}
