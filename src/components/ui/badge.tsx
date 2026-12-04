import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "success" | "warn" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-canvas text-ink-2",
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The blue tick admin gives to trusted experts. */
export function VerifiedTick({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label="Verified by InEdX"
      className={cn("shrink-0", className)}
    >
      <title>Verified by InEdX</title>
      <path
        fill="#203FBE"
        d="M12 1.5l2.6 2 3.2-.3 1 3.1 2.8 1.6-.8 3.1 1.6 2.8-2.4 2.1-.1 3.3-3.2.7-1.8 2.7-3-1.3-3 1.3-1.8-2.7-3.2-.7-.1-3.3L.8 14l1.6-2.8-.8-3.1 2.8-1.6 1-3.1 3.2.3z"
      />
      <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
