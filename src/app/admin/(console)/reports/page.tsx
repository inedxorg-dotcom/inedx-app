import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { closeReport } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Reports" };

type Row = {
  id: string;
  reason: string;
  created_at: string;
  reporter: { email: string } | null;
  target: { id: string; email: string; full_name: string | null } | null;
};

export default async function ReportsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, reason, created_at, reporter:profiles!reports_reporter_id_fkey(email), target:profiles!reports_target_profile_id_fkey(id, email, full_name)",
    )
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .limit(100);

  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted">
          Profiles reported by members. To suspend someone, find them in Members.
        </p>
      </div>

      {error && <p className="text-sm text-danger">{error.message}</p>}

      {rows.length === 0 ? (
        <div className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">
          No open reports.
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-5 shadow-card">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold text-ink">
                  {r.target?.full_name || r.target?.email || "Deleted account"}
                  {r.target?.full_name && <span className="font-normal text-muted"> · {r.target.email}</span>}
                </span>
                <span className="text-muted">
                  Reported by {r.reporter?.email ?? "unknown"} ·{" "}
                  {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
              </div>
              <p className="rounded-lg bg-canvas px-3.5 py-2.5 text-sm text-ink-2">{r.reason}</p>
              <div className="flex gap-2">
                <form action={closeReport}>
                  <input type="hidden" name="reportId" value={r.id} />
                  <input type="hidden" name="status" value="resolved" />
                  <button className="h-9 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover">
                    Mark resolved
                  </button>
                </form>
                <form action={closeReport}>
                  <input type="hidden" name="reportId" value={r.id} />
                  <input type="hidden" name="status" value="dismissed" />
                  <button className="h-9 rounded-lg px-3 text-sm font-semibold text-ink-2 ring-1 ring-line-strong hover:bg-canvas">
                    Dismiss
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
