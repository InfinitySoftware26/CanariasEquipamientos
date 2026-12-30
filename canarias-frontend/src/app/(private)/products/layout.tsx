"use client";

import { useAuthStore } from "@/store/auth.store";
import { StaffRole } from "@/types/auth.types";

const ALLOWED_ROLES = [StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.SUPER_ADMIN];

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  const hydrated = useAuthStore((state) => state.hydrated);
  const activeRole = useAuthStore((state) => state.activeRole);
  const societyId = useAuthStore((state) => state.selectedSocietyId);

  if (!hydrated) return null;

  if (!activeRole || !ALLOWED_ROLES.includes(activeRole)) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0E1726] p-8 text-center">
        <p className="text-white/60">No tenés permisos para acceder a esta sección.</p>
      </div>
    );
  }

  if (!societyId) return null;

  return <div key={societyId}>{children}</div>;
}
