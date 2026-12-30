interface KpiCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  onClick?: () => void;
}

export function KpiCard({
  title,
  value,
  icon,
  trend = "neutral",
  onClick,
}: KpiCardProps) {
  const trendColor =
    trend === "up"
      ? "text-green-400"
      : trend === "down"
        ? "text-red-400"
        : "text-white/60";

  const className = `
    relative overflow-hidden rounded-2xl border border-white/10
    bg-white/5 p-5 text-left backdrop-blur-xl transition
    ${onClick ? "cursor-pointer hover:border-[#ffa408]/40 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa408]" : ""}
  `;

  const content = (
    <>
      {icon && <div className="mb-3 text-[#ffa408]">{icon}</div>}
      <p className="text-sm text-white/50">{title}</p>
      <h3 className={`mt-2 text-3xl font-bold ${trendColor}`}>{value}</h3>
      <div className="absolute -top-10 -right-5 h-24 w-24 rounded-full bg-[#ffa408]/10 blur-2xl" />
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}
