"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, RefreshCw, Route } from "lucide-react";

import { getRouteSheets } from "@/services/route-sheets/routeSheets.service";
import { RouteSheet } from "@/types/rotue-sheets/routeSheets.types";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";

function localDate(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

function routeDate(value: string) {
  return value.slice(0, 10);
}

const statusLabels: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En curso",
  completed: "Completada",
  cancelled: "Cancelada",
};

export default function SchedulePage() {
  const activeRole = useAuthStore((state) => state.activeRole);
  const isCollector = activeRole === StaffRole.COLLECTOR;
  const [sheets, setSheets] = useState<RouteSheet[]>([]);
  const [date, setDate] = useState(() => localDate(new Date()));
  const [showAllDates, setShowAllDates] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSheets(await getRouteSheets());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar la agenda de hojas de ruta.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleSheets = useMemo(
    () =>
      sheets
        .filter((sheet) => showAllDates || routeDate(sheet.routeDate) === date)
        .sort(
          (left, right) =>
            routeDate(left.routeDate).localeCompare(routeDate(right.routeDate)) ||
            (left.zoneName ?? "").localeCompare(right.zoneName ?? ""),
        ),
    [date, sheets, showAllDates],
  );

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Agenda operativa</h1>
          <p className="mt-2 text-white/60">
            Hojas de ruta y cobranzas programadas para la sociedad activa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-white/80 transition hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Actualizar
        </button>
      </header>

      <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-sm text-cyan-100/70">
        La agenda utiliza hojas de ruta existentes. El backend no ofrece un
        calendario independiente de citas o eventos.
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#101927] p-5 sm:flex-row sm:items-end sm:justify-between">
        <label className="block text-sm text-white/60">
          Fecha de ruta
          <input
            type="date"
            value={date}
            disabled={showAllDates}
            onChange={(event) => setDate(event.target.value)}
            className="mt-2 h-11 rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none focus:border-[#F5A300] disabled:opacity-50"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-3 text-sm text-white/70">
          <input
            type="checkbox"
            checked={showAllDates}
            onChange={(event) => setShowAllDates(event.target.checked)}
            className="h-4 w-4 accent-[#F5A300]"
          />
          Mostrar todas las fechas
        </label>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          <span role="alert">{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-semibold underline"
          >
            Reintentar
          </button>
        </div>
      )}

      <section className="space-y-3">
        {loading ? (
          <p className="py-12 text-center text-white/50" role="status">
            Cargando agenda...
          </p>
        ) : visibleSheets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center text-white/50">
            <CalendarDays className="mx-auto mb-3 text-white/30" size={28} />
            No hay hojas de ruta para la fecha seleccionada.
          </div>
        ) : (
          visibleSheets.map((sheet) => {
            const href = isCollector
              ? `/route-sheets/collector/${sheet.routeSheetId}`
              : `/route-sheets/${sheet.routeSheetId}`;

            return (
              <article
                key={sheet.routeSheetId}
                className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#101927] p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <span className="rounded-xl bg-[#F5A300]/10 p-3 text-[#F5A300]">
                    <Route size={20} />
                  </span>
                  <div>
                    <p className="font-semibold text-white">
                      {sheet.zoneName || "Zona sin nombre"}
                    </p>
                    <p className="mt-1 text-sm text-white/55">
                      {new Date(`${routeDate(sheet.routeDate)}T12:00:00`).toLocaleDateString(
                        "es-AR",
                        {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        },
                      )}
                      {sheet.staffName ? ` · ${sheet.staffName}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:justify-end">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs capitalize text-white/70">
                    {statusLabels[sheet.status] ?? sheet.status}
                  </span>
                  <Link
                    href={href}
                    className="rounded-xl bg-[#F5A300] px-4 py-2 text-sm font-semibold text-[#111827] transition hover:bg-[#ffb21c]"
                  >
                    Ver recorrido
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
