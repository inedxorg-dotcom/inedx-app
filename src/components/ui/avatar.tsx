import { cn } from "@/lib/cn";

function initials(name: string | null | undefined, email: string) {
  const source = name?.trim() || email.split("@")[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "U";
}

export function Avatar({
  name,
  email,
  src,
  size = 40,
  className,
}: {
  name: string | null;
  email: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };

  if (src) {
    return (
      // Google profile photos come from many hosts; a plain img keeps it simple.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        style={style}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-semibold text-white",
        className,
      )}
    >
      {initials(name, email)}
    </span>
  );
}
