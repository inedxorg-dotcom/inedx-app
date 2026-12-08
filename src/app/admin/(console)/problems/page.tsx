import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Problems" };

type Row = { id: number; target_type: string | null; details: Record<string, unknown>; created_at: string };

/** Things that went wrong on the live site (also emailed). Newest first. */
export default async function ProblemsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, target_type, details, created_at")
    .eq("action", "problem")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];

  const dayAgo = Date.now() - 86_400_000;
  const today = rows.filter((r) => new Date(r.created_at).getTime() > dayAgo).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Problems</h1>
        <p className="mt-1 text-sm text-muted">
          Errors people hit on the live site, newest first. {today} in the last 24 hours. The same problem is listed at most
          once an hour.
        </p>
      </div>

      {error && <p className="text-sm text-danger">{error.message}</p>}

      <ul className="flex flex-col gap-3">
        {rows.length === 0 && (
          <li className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">
            No problems recorded. 🎉
          </li>
        )}
        {rows.map((r) => {
          const { message, ...rest } = r.details ?? {};
          return (
            <li key={r.id} className="flex flex-col gap-2 rounded-card border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-ink">{r.target_type ?? "Error"}</p>
                <p className="text-xs text-muted">
                  {new Date(r.created_at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                  })}
                </p>
              </div>
              {typeof message === "string" && message && (
                <p className="break-words rounded-lg bg-canvas px-3 py-2 font-mono text-xs text-ink-2">{message}</p>
              )}
              {Object.keys(rest).length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
                  {Object.entries(rest).map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted">{k}</dt>
                      <dd className="break-all text-ink-2">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
