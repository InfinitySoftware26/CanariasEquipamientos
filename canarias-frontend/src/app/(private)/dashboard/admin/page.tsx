"use client";

import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  Clock3,
  PackageSearch,
  Truck,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { RecentActivity } from "@/components/admin/RecentActivity";
import { RecentSalesTable } from "@/components/admin/RecentSalesTable";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { QuickActionCard } from "@/components/dashboard/QuickActionCard";
import { useAdminDashboard } from "@/hooks/admin/useAdminDashboard";
import { useAuthStore } from "@/store/auth.store";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function AdminDashboard() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const {
    loading,
    error,
    metrics,
    pipeline,
    activities,
    recentSales,
    pendingClosures,
    refresh,
  } = useAdminDashboard();

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-40 rounded-3xl bg-white/5" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-32 rounded-2xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section className="flex min-h-[320px] items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-red-400/20 bg-red-500/10 p-8 text-center">
          <XCircle size={40} className="mx-auto mb-4 text-red-400" />
          <h1 className="text-xl font-semibold text-white">
            No se pudo cargar el panel
          </h1>
          <p className="mt-2 text-sm text-white/60">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-5 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            Reintentar
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <DashboardHero
        badge="Panel administrativo"
        title={`Buen día ${user?.name ?? "Administrador"}`}
        subtitle="Revisá primero las operaciones pendientes y continuá con la gestión diaria."
        action={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs text-white/50">Importe vendido hoy</p>
              <p className="mt-1 text-xl font-bold text-white">
                {formatCurrency(metrics.salesAmountToday)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push("/sales/preload")}
              className="rounded-xl bg-[#ffa408] px-5 py-3 font-semibold text-black transition hover:bg-[#ffb21c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              + Nueva venta
            </button>
          </div>
        }
      />

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Pendientes para resolver
          </h2>
          <p className="mt-1 text-sm text-white/50">
            Seleccioná una tarea para abrir directamente su listado.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <KpiCard
            title="Ventas de hoy"
            value={metrics.salesToday}
            icon={<ClipboardCheck size={20} />}
            onClick={() => router.push("/sales")}
          />
          <KpiCard
            title="Por validar"
            value={pipeline.adminValidation}
            icon={<Clock3 size={20} />}
            onClick={() =>
              router.push("/sales?status=PENDING_ADMIN_VALIDATION")
            }
          />
          <KpiCard
            title="Visitas ambientales"
            value={pipeline.envVisit}
            icon={<AlertTriangle size={20} />}
            onClick={() =>
              router.push("/sales?status=PENDING_ENVIRONMENTAL_VISIT")
            }
          />
          <KpiCard
            title="Entregas pendientes"
            value={pipeline.delivery}
            icon={<Truck size={20} />}
            onClick={() => router.push("/sales?status=PENDING_DELIVERY")}
          />
          <KpiCard
            title="Cierres por validar"
            value={pendingClosures}
            icon={<Banknote size={20} />}
            onClick={() => router.push("/closures")}
          />
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Accesos directos</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <QuickActionCard
            title="Stock y abastecimiento"
            description="Ver necesidades y recepciones"
            icon={<PackageSearch size={22} />}
            onClick={() => router.push("/stock")}
          />
          <QuickActionCard
            title="Alertas de mora"
            description="Revisar clientes con cuotas vencidas"
            icon={<AlertTriangle size={22} />}
            onClick={() => router.push("/overdue-alerts")}
          />
          <QuickActionCard
            title="Caja"
            description="Consultar saldos y cierres"
            icon={<Banknote size={22} />}
            onClick={() => router.push("/balances")}
          />
          <QuickActionCard
            title="Reportes"
            description="Descargar información de la sociedad"
            icon={<ClipboardCheck size={22} />}
            onClick={() => router.push("/reports")}
          />
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Actividad reciente
          </h2>
          <p className="mt-1 text-sm text-white/50">
            Últimos cambios en ventas.
          </p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <RecentActivity activities={activities.slice(0, 5)} />
          <RecentSalesTable sales={recentSales.slice(0, 5)} />
        </div>
      </section>
    </div>
  );
}
