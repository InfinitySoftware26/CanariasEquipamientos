import { ReactNode } from "react";

export interface DashboardCardProps {
  title: string;
  value?: string | number;

  description?: string;

  icon?: ReactNode;

  onClick?: () => void;

  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function DashboardCard({
  title,
  value,
  description,
  icon,
  onClick,
  secondaryAction,
}: DashboardCardProps) {
  return (
    <div className="flex h-full flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-white/20 hover:bg-white/[0.07]">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="flex flex-1 flex-col items-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa408]"
        >
          {icon && <div className="mb-3 text-[#ffa408]">{icon}</div>}
          <h3 className="font-semibold text-white">{title}</h3>
          {value !== undefined && (
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          )}
          {description && (
            <p className="mt-1 text-sm text-white/60">{description}</p>
          )}
        </button>
      ) : (
        <div className="flex flex-1 flex-col items-start text-left">
          {icon && <div className="mb-3 text-[#ffa408]">{icon}</div>}
          <h3 className="font-semibold text-white">{title}</h3>
          {value !== undefined && (
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          )}
          {description && (
            <p className="mt-1 text-sm text-white/60">{description}</p>
          )}
        </div>
      )}

      {secondaryAction && (
        <button
          type="button"
          className="self-start text-sm text-[#ffa408] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa408]"
          onClick={secondaryAction.onClick}
        >
          {secondaryAction.label}
        </button>
      )}
    </div>
  );
}
