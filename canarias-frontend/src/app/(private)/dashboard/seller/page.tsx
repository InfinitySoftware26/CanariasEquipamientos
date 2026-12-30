"use client";

import { DollarSign, Users, ShoppingCart } from "lucide-react";

import { useRouter } from "next/navigation";

import { useAuthStore } from "@/store/auth.store";

import { useSellerDashboard } from "@/hooks/seller/useSellerDashboard";

import { KpiCard } from "@/components/dashboard/KpiCard";

import { PipelineCard } from "@/components/dashboard/PipelineCard";

import { QuickActionCard } from "@/components/dashboard/QuickActionCard";
import { DashboardHero } from "@/components/dashboard/DashboardHero";

export default function SellerDashboard() {
  const user = useAuthStore((state) => state.user);

  const router = useRouter();

  const { kpis, pipeline, alerts, loading, error, refresh } =
    useSellerDashboard();

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-48 rounded-3xl bg-white/5" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 rounded-2xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section className="rounded-3xl border border-red-400/20 bg-red-500/10 p-6">
        <h1 className="text-xl font-bold text-white">
          No se pudo cargar el dashboard
        </h1>
        <p className="mt-2 text-sm text-white/60">{error}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-5 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
        >
          Reintentar
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-10">
      {/* HERO */}

      <DashboardHero
        title={`Buen día ${user?.name ?? "Usuario"} 👋`}
        subtitle="
Este es tu resumen comercial. Revisá tus ventas pendientes y continuá tu gestión.
"
        action={
          <button
            onClick={() => router.push("/sales/preload")}
            className="
rounded-xl
bg-[#ffa408]
px-5
py-3
font-semibold
text-black
transition
hover:scale-105
"
          >
            + Nueva venta
          </button>
        }
      />
      {/* KPIS */}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Resumen del día</h2>

        <div
          className="
grid
grid-cols-1
gap-4
md:grid-cols-2
xl:grid-cols-4
"
        >
          <KpiCard title="Ventas realizadas" value={kpis.salesToday} />

          <KpiCard title="Ventas cerradas" value={kpis.approvedSales} />

          <KpiCard title="Ventas pendientes" value={kpis.pendingClients} />

          <KpiCard
            title="Comisión mensual"
            value={`$${kpis.monthlyCommission.toLocaleString("es-AR")}`}
          />
        </div>
      </section>

      {/* PIPELINE */}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          Seguimiento de ventas
        </h2>

        <div
          className="
grid
grid-cols-2
gap-4
lg:grid-cols-5
"
        >
          <PipelineCard title="En revisión" value={pipeline.validation} />

          <PipelineCard title="Visita" value={pipeline.visit} />

          <PipelineCard title="Entrega" value={pipeline.delivery} />

          <PipelineCard title="Cerradas" value={pipeline.closed} highlight />

          <PipelineCard title="Rechazadas" value={pipeline.rejected} />
        </div>
      </section>

      {/* ALERTAS */}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Alertas</h2>

        {alerts.length === 0 ? (
          <div
            className="
rounded-2xl
border
border-white/10
bg-white/5
p-5
text-white/50
"
          >
            No tenés alertas pendientes
          </div>
        ) : (
          alerts.map((alert, index) => (
            <div
              key={index}
              className="
rounded-2xl
border
border-amber-500/20
bg-amber-500/10
p-4
text-amber-300
"
            >
              ⚠ {alert}
            </div>
          ))
        )}
      </section>

      {/* QUICK ACTIONS */}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Acciones rápidas</h2>

        <div
          className="
grid
gap-4
md:grid-cols-3
"
        >
          <QuickActionCard
            title="Nueva venta"
            description="Crear operación comercial"
            icon={<ShoppingCart size={22} />}
            onClick={() => router.push("/sales/preload")}
          />

          <QuickActionCard
            title="Mis clientes"
            description="Consultar cartera"
            icon={<Users size={22} />}
            onClick={() => router.push("/client")}
          />

          <QuickActionCard
            title="Mis ventas"
            description="Ver seguimiento"
            icon={<DollarSign size={22} />}
            onClick={() => router.push("/sales/my")}
          />
        </div>
      </section>
    </div>
  );
}
