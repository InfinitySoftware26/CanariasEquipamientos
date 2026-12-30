"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Sale } from "@/types/sales/sale.type";
import { getClosures } from "@/services/closures/closures.service";
import { getPayments } from "@/services/payments/payments.service";
import {
  getMyRouteSheets,
  getRouteSheetById,
} from "@/services/route-sheets/routeSheets.service";
import { RouteSheet } from "@/types/rotue-sheets/routeSheets.types";

function getLocalDate() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function useCollectorDashboard(sales: Sale[]) {
  const [collectedToday, setCollectedToday] = useState(0);
  const [failedVisits, setFailedVisits] = useState(0);
  const [todayRoutes, setTodayRoutes] = useState<RouteSheet[]>([]);
  const [closureStatus, setClosureStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const today = getLocalDate();

      const [payments, closures, allRoutes] = await Promise.all([
        getPayments({ from: today, to: today }),
        getClosures({ closingDate: today }),
        getMyRouteSheets(),
      ]);

      const todayRoutes = allRoutes.filter(
        (route) => route.routeDate.split("T")[0] === today,
      );
      const routeDetails = await Promise.all(
        todayRoutes.map((route) => getRouteSheetById(route.routeSheetId)),
      );

      setCollectedToday(
        payments.reduce(
          (sum, payment) =>
            sum + Number(payment.totalReceived ?? payment.amount ?? 0),
          0,
        ),
      );
      setFailedVisits(
        routeDetails.reduce(
          (sum, route) =>
            sum + route.items.filter((item) => item.result === "failed").length,
          0,
        ),
      );
      setTodayRoutes(todayRoutes);
      setClosureStatus(closures[0]?.status ?? null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las métricas de la jornada.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const stats = useMemo(() => {
    const pendingVisit = sales.filter(
      (sale) => sale.status.toLowerCase() === "pending_environmental_visit",
    ).length;
    const pendingDelivery = sales.filter(
      (sale) => sale.status.toLowerCase() === "pending_delivery",
    ).length;
    const rejected = sales.filter((sale) =>
      ["environmental_rejected", "rejected_admin"].includes(
        sale.status.toLowerCase(),
      ),
    ).length;

    return {
      pendingVisit,
      pendingDelivery,
      rejected,
      assigned: sales.length,
      collectedToday,
      failedVisits,
      dailyClosure: closureStatus !== null,
      closureStatus,
      routeAssigned: todayRoutes.length > 0,
      todayRouteCount: todayRoutes.length,
    };
  }, [
    sales,
    todayRoutes,
    collectedToday,
    failedVisits,
    closureStatus,
  ]);

  const alerts = useMemo(() => {
    const result: string[] = [];

    if (stats.pendingVisit > 0) {
      result.push(`${stats.pendingVisit} visitas ambientales pendientes.`);
    }
    if (stats.pendingDelivery > 0) {
      result.push(`${stats.pendingDelivery} entregas pendientes.`);
    }
    if (stats.failedVisits > 0) {
      result.push(`${stats.failedVisits} visitas fallidas para revisar.`);
    }
    if (stats.rejected > 0) {
      result.push(`${stats.rejected} operaciones rechazadas.`);
    }
    if (!stats.routeAssigned) {
      result.push("No posee hoja de ruta asignada para hoy.");
    }
    if (!stats.dailyClosure) {
      result.push("Todavía no realizó el cierre diario.");
    } else if (stats.closureStatus === "rejected") {
      result.push("El cierre diario fue rechazado y requiere atención.");
    }

    return result;
  }, [stats]);

  return { stats, alerts, loading, error, refresh, todayRoutes };
}
