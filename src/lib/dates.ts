import { formatMonth } from "@/lib/expert-constants";

/** "Jan 2020 – Present", "Jan 2020 – Mar 2023", "Current role" … never a dangling dash. */
export function dateRange(start: string | null, end: string | null, current: boolean) {
  const from = formatMonth(start);
  const to = current ? "Present" : formatMonth(end);
  if (from && to) return `${from} – ${to}`;
  if (from) return from;
  if (to) return current ? "Current role" : to;
  return null;
}
