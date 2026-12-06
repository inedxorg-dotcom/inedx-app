// Safe to import from client components (no server code here).

export const DECLINE_REASONS = [
  { key: "dates", label: "Not available on these dates" },
  { key: "topic", label: "The topic is outside my expertise" },
  { key: "fee", label: "The fee doesn't work for me" },
  { key: "location", label: "The location or travel doesn't work" },
  { key: "notice", label: "Not enough notice" },
  { key: "other", label: "Another reason" },
] as const;

export const REQUEST_STATUS: Record<string, { label: string; tone: "warn" | "success" | "danger" | "neutral" | "brand" }> = {
  sent: { label: "Waiting for reply", tone: "warn" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
  completed: { label: "Completed", tone: "brand" },
};

export function formatInr(n: number | null | undefined) {
  if (n == null) return null;
  return "₹" + n.toLocaleString("en-IN");
}

export function formatDay(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d + (d.length === 10 ? "T00:00:00Z" : "")).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
