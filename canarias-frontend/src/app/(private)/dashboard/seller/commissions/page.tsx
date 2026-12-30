"use client";

import {
  Calendar,
  Wallet,
  CheckCircle2,
  Target,
  FileText,
  TrendingUp,
} from "lucide-react";

import { getDisplayCode } from "@/lib/sales/displayCode";
import { useSellerCommissions } from "@/hooks/seller/useSellerCommission";
import { CommissionCard } from "@/components/sale/details/ComissionCard";

export default function SellerCommissionsPage() {
  const {
    closedSales,
    monthlyCommission,
    totalCommission,
    averageCommission,
    monthlyHistory,
    loading,
    error,
    refresh,
  } = useSellerCommissions();
  const maxMonthlyCommission = Math.max(
    ...monthlyHistory.map((item) => item.total),
    1,
  );
  const monthLabel = (month: number) =>
    new Intl.DateTimeFormat("es-AR", { month: "short" })
      .format(new Date(new Date().getFullYear(), month, 1))
      .replace(".", "");

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-4xl font-bold text-[#F5A300]">Mis comisiones</h1>

        <p className="mt-2 text-white/60">
          Seguimiento de las comisiones generadas por tus ventas cerradas.
        </p>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          <span role="alert">{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="font-semibold underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && (
        <p className="text-sm text-white/50" role="status">
          Cargando comisiones...
        </p>
      )}

      <section className="grid gap-5 lg:grid-cols-4">
        <CommissionCard
          icon={<Calendar size={22} />}
          title="Comisión mensual"
          value={`$ ${monthlyCommission.toLocaleString("es-AR")}`}
          subtitle="Ventas cerradas este mes"
          extra={closedSales.length.toString()}
        />

        <CommissionCard
          icon={<Wallet size={22} />}
          title="Comisión acumulada"
          value={`$ ${totalCommission.toLocaleString("es-AR")}`}
          subtitle="Desde tu registro"
        />

        <CommissionCard
          icon={<CheckCircle2 size={22} />}
          title="Ventas cerradas"
          value={closedSales.length.toString()}
          subtitle="Totales"
        />

        <CommissionCard
          icon={<Target size={22} />}
          title="Promedio por venta"
          value={`$ ${averageCommission.toLocaleString("es-AR")}`}
          subtitle="Comisión promedio"
        />
      </section>

      <section className="rounded-3xl border border-white/10 bg-[#111827] p-6 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <TrendingUp size={20} className="text-[#F5A300]" />

          <h2 className="text-2xl font-semibold text-white">
            Historial mensual
          </h2>
        </div>

        {monthlyHistory.every((item) => item.total === 0) ? (
          <div className="flex h-72 items-center justify-center rounded-2xl border border-dashed border-white/10 text-center text-white/40">
            Todavía no hay comisiones de ventas cerradas para este año.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="grid h-72 min-w-[720px] grid-cols-12 gap-3 rounded-2xl border border-white/5 bg-black/10 px-4 pb-4 pt-6">
              {monthlyHistory.map((item) => {
                const barHeight =
                  item.total === 0
                    ? 0
                    : Math.max(
                        (item.total / maxMonthlyCommission) * 100,
                        4,
                      );

                return (
                  <div
                    key={item.month}
                    className="flex min-w-0 flex-col items-center justify-end gap-2"
                    title={`${monthLabel(item.month)}: $${item.total.toLocaleString("es-AR")}`}
                  >
                    <span className="w-full truncate text-center text-[10px] text-white/45">
                      {item.total > 0
                        ? `$${item.total.toLocaleString("es-AR")}`
                        : ""}
                    </span>
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="w-full max-w-10 rounded-t-md bg-[#F5A300] transition-all"
                        style={{ height: `${barHeight}%` }}
                        aria-label={`${monthLabel(item.month)}: $${item.total.toLocaleString("es-AR")}`}
                      />
                    </div>
                    <span className="text-xs capitalize text-white/55">
                      {monthLabel(item.month)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-white/10 bg-[#111827] shadow-xl">
        <div className="border-b border-white/10 p-6">
          <div className="flex items-center gap-3">
            <FileText size={20} className="text-[#F5A300]" />

            <h2 className="text-2xl font-semibold text-white">
              Ventas que generaron comisión
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5 text-left text-sm text-white/50">
              <tr>
                <th className="px-6 py-4">Venta</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">Fecha cierre</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Comisión</th>
              </tr>
            </thead>

            <tbody>
              {closedSales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center text-white/40">
                    Aún no tenés ventas cerradas
                  </td>
                </tr>
              ) : (
                closedSales.map((sale) => (
                  <tr
                    key={sale.saleId}
                    className="border-b border-white/5 hover:bg-white/5"
                  >
                    <td className="px-6 py-4">
                      {getDisplayCode("VTA", sale.saleId)}
                    </td>

                    <td className="px-6 py-4">
                      {sale.client?.name} {sale.client?.surname}
                    </td>

                    <td className="px-6 py-4">
                      {sale.products?.map((p) => p.product?.name).join(", ")}
                    </td>

                    <td className="px-6 py-4">
                      {new Date(sale.saleDate).toLocaleDateString("es-AR")}
                    </td>

                    <td className="px-6 py-4">Cerrada</td>

                    <td className="px-6 py-4 text-right font-semibold text-[#F5A300]">
                      ${Number(sale.sellerCommission).toLocaleString("es-AR")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
