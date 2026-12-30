interface PipelineCardProps {
  title: string;
  value: number;
  highlight?: boolean;
  onClick?: () => void;
}

export function PipelineCard({
  title,
  value,
  highlight = false,
  onClick,
}: PipelineCardProps) {
  const className = `
    rounded-2xl border p-5 text-left transition
    ${
      highlight
        ? "border-[#ffa408]/40 bg-[#ffa408]/10"
        : "border-white/10 bg-white/5"
    }
    ${onClick ? "cursor-pointer hover:border-[#ffa408]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffa408]" : ""}
  `;

  const content = (
    <>
      <p className="text-xs uppercase tracking-wide text-white/50">{title}</p>

      <p
        className={`
          mt-3
          text-3xl
          font-bold
          ${highlight ? "text-[#ffa408]" : "text-white"}
        `}
      >
        {value}
      </p>
    </>
  );

  return onClick ? (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
