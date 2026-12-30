import { useMemo } from "react";
import { useSellerSales } from "./useSellerSale";

const normalize = (status: string) => status?.toLowerCase();

export function useSellerDashboard() {
  const { sales, loading, error, refresh } = useSellerSales();

  return useMemo(() => {
    const pipeline = {
      validation: 0,
      visit: 0,
      delivery: 0,
      closed: 0,
      rejected: 0,
    };

    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    let monthlyCommission = 0;
    let salesToday = 0;

    for (const sale of sales) {
      const status = normalize(sale.status);
      const saleDate = new Date(sale.saleDate);
      const saleDateKey = sale.saleDate?.slice(0, 10);

      if (
        !Number.isNaN(saleDate.getTime()) &&
        saleDateKey === today
      ) {
        salesToday++;
      }

      switch (status) {
        case "pending_admin_validation":
          pipeline.validation++;
          break;

        case "pending_environmental_visit":
          pipeline.visit++;
          break;

        case "pending_delivery":
          pipeline.delivery++;
          break;

        case "closed":
          pipeline.closed++;
          break;

        case "rejected_admin":
        case "environmental_rejected":
          pipeline.rejected++;
          break;
      }

      // Comisión mensual del vendedor
      const isCurrentMonth =
        !Number.isNaN(saleDate.getTime()) &&
        saleDateKey.slice(0, 7) === today.slice(0, 7);

      if (status === "closed" && isCurrentMonth) {
        monthlyCommission += Number(sale.sellerCommission ?? 0);
      }
    }

    const alerts: string[] = [];

    if (pipeline.validation > 5) {
      alerts.push("Tenés varias ventas esperando validación");
    }

    if (pipeline.delivery > 3) {
      alerts.push("Hay entregas pendientes de seguimiento");
    }

    return {
      kpis: {
        salesToday,

        approvedSales: pipeline.closed,

        pendingClients: pipeline.validation + pipeline.visit,

        monthlyCommission,
      },

      pipeline,

      alerts,

      loading,

      error,
      refresh,
    };
  }, [sales, loading, error, refresh]);
}
