import { cn } from "@/lib/cn";

export function StrengthMeter({ score, compact = false }: { score: number; compact?: boolean }) {
  const label = score >= 90 ? "All-star" : score >= 70 ? "Strong" : score >= 40 ? "Getting there" : "Just started";
  return (
    <div className={cn("flex flex-col gap-2", !compact && "rounded-card border border-line bg-white p-5 shadow-card")}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-ink">Profile strength</span>
        <span className="text-sm text-muted">
          <span className="font-semibold text-ink tabular-nums">{score}%</span> · {label}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile strength"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", score >= 70 ? "bg-teal" : "bg-brand")}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
