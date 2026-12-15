/** Openings: shared shape and date format for the expert pages. */
export type OpeningRow = { id: string; title: string; body: string; status: string; created_at: string };

export const postedOn = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
