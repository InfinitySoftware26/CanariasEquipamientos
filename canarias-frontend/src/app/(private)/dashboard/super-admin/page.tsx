"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/auth/useAuth";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { apiFetch } from "@/services/apiFetch.service";
import { getStaff } from "@/services/staff.service";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";

interface Society {
  isActive?: boolean;
  active?: boolean;
  status?: string;
}

interface StaffMember {
  role?: string;
  isActive?: boolean;
  active?: boolean;
  status?: string;
}

interface DashboardStats {
  totalSocieties: number | null;
  activeSocieties: number | null;
  administrators: number | null;
  managers: number | null;
  activeUsers: number | null;
}

const INITIAL_STATS: DashboardStats = {
  totalSocieties: null,
  activeSocieties: null,
  administrators: null,
  managers: null,
  activeUsers: null,
};

const RESOURCE_LABELS = {
  societies: "sociedades",
  staff: "usuarios y roles",
} as const;

type Resource = keyof typeof RESOURCE_LABELS;

function normalizeArray<T>(payload: unknown): T[] | null {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return null;

  const data = (payload as Record<string, unknown>).data;
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const items = (data as Record<string, unknown>).items;
    if (Array.isArray(items)) return items as T[];
  }

  return null;
}

function isRecordActive(record: {
  isActive?: boolean;
  active?: boolean;
  status?: string;
}): boolean | null {
  if (typeof record.isActive === "boolean") return record.isActive;
  if (typeof record.active === "boolean") return record.active;
  if (typeof record.status === "string") {
    return record.status.toLowerCase() === "active";
  }
  return null;
}

function countActive<T extends Parameters<typeof isRecordActive>[0]>(
  records: T[] | null,
): number | null {
  if (!records || records.some((record) => isRecordActive(record) === null)) {
    return null;
  }

  return records.filter((record) => isRecordActive(record)).length;
}

function countRole(
  records: StaffMember[] | null,
  role: StaffRole,
): number | null {
  if (!records) return null;
  return records.filter((record) => record.role === role).length;
}

function displayMetric(value: number | null): number | string {
  return value === null ? "—" : value;
}

export default function SuperAdminDashboardPage() {
  const router = useRouter();
  const { user, accessToken, hydrated } = useAuth();
  const selectedSociety = useAuthStore((state) => state.selectedSociety);
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);
  const [unavailableResources, setUnavailableResources] = useState<Resource[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!accessToken) {
      setUnavailableResources(["societies", "staff"]);
      setStats(INITIAL_STATS);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const fetchSocieties = async (): Promise<Society[]> => {
      const response = await apiFetch("/societies", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        throw new Error(
          `No se pudieron cargar las sociedades (${response.status})`,
        );
      }

      const payload: unknown = await response.json();
      const items = normalizeArray<Society>(payload);
      if (!items) {
        throw new Error("La respuesta de sociedades no contiene una lista");
      }
      return items;
    };

    const [societiesResult, staffResult] = await Promise.allSettled([
      fetchSocieties(),
      getStaff(),
    ]);
    const failedResources: Resource[] = [];
    const societies =
      societiesResult.status === "fulfilled" ? societiesResult.value : null;
    const staff = staffResult.status === "fulfilled" ? staffResult.value : null;

    if (!societies) failedResources.push("societies");
    if (!staff) failedResources.push("staff");

    setUnavailableResources(failedResources);
    setStats({
      totalSocieties: societies?.length ?? null,
      activeSocieties: countActive(societies),
      administrators: countRole(staff, StaffRole.ADMIN),
      managers: countRole(staff, StaffRole.MANAGER),
      activeUsers: countActive(staff),
    });
    setLoading(false);
    setRefreshing(false);
  }, [accessToken]);

  useEffect(() => {
    if (!hydrated) return;
    void loadDashboard();
  }, [hydrated, loadDashboard]);

  const refresh = () => {
    setRefreshing(true);
    void loadDashboard();
  };

  if (loading) {
    return (
      <main className="space-y-8 p-6">
        <div className="h-40 animate-pulse rounded-3xl bg-white/5" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[...Array(5)].map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl bg-white/5"
            />
          ))}
        </div>
      </main>
    );
  }

  const displayName = user?.name ?? user?.email ?? "Administrador de plataforma";

  return (
    <main className="space-y-8 p-6">
      <DashboardHero
        title={`Hola, ${displayName}`}
        badge="Superadministración"
        subtitle={
          selectedSociety?.name
            ? `Sociedad activa: ${selectedSociety.name}. Revisa sus usuarios y el estado general de la plataforma.`
            : "Supervisa el estado general de las sociedades."
        }
        action={
          <button
            type="button"
            onClick={() => router.push("/select-society")}
            className="rounded-xl bg-[#ffa408] px-5 py-3 font-semibold text-black transition hover:bg-[#ffb21c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Abrir selector de sociedad
          </button>
        }
      />

      {unavailableResources.length > 0 ? (
        <div
          role="status"
          className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100"
        >
          No se pudieron cargar {unavailableResources
            .map((resource) => RESOURCE_LABELS[resource])
            .join(" y ")}. Las métricas afectadas se muestran como “—”.
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-emerald-300">
          <CheckCircle2 size={17} aria-hidden="true" />
          Datos de plataforma actualizados
        </div>
      )}

      <section aria-label="Indicadores de plataforma">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Resumen de plataforma
            </h2>
            <p className="mt-1 text-sm text-white/50">
              Estado global de sociedades y personal de la sociedad activa.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Actualizar indicadores"
            className="rounded-xl border border-white/10 p-3 text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A300] disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <KpiCard
            title="Sociedades"
            value={displayMetric(stats.totalSocieties)}
            icon={<Building2 size={19} />}
          />
          <KpiCard
            title="Sociedades activas"
            value={displayMetric(stats.activeSocieties)}
            icon={<Building2 size={19} />}
          />
          <KpiCard
            title="Administradores de la sociedad"
            value={displayMetric(stats.administrators)}
            icon={<Shield size={19} />}
          />
          <KpiCard
            title="Gerentes de la sociedad"
            value={displayMetric(stats.managers)}
            icon={<Users size={19} />}
          />
          <KpiCard
            title="Personal activo de la sociedad"
            value={displayMetric(stats.activeUsers)}
            icon={<Users size={19} />}
          />
        </div>
      </section>

      <section aria-label="Acciones de plataforma">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Accesos rápidos
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <DashboardCard
            title="Gestionar personal"
            description={`Personal de ${selectedSociety?.name ?? "la sociedad activa"}: ${displayMetric(stats.administrators)} administradores · ${displayMetric(stats.managers)} gerentes`}
            icon={<Users size={22} />}
            onClick={() => router.push("/staff")}
          />
        </div>
      </section>
    </main>
  );
}
