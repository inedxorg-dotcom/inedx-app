import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { setStatus, setVerified } from "@/app/admin/actions";
import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedTick } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Members" };

type Row = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: "expert" | "institution" | null;
  status: "active" | "suspended";
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "expert", label: "Experts" },
  { key: "institution", label: "Institutions" },
  { key: "suspended", label: "Suspended" },
] as const;

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string }>;
}) {
  const { q = "", filter = "all" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, role, status, is_verified, is_admin, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (filter === "expert" || filter === "institution") query = query.eq("role", filter);
  if (filter === "suspended") query = query.eq("status", "suspended");

  const term = q.replace(/[,()%*]/g, " ").trim();
  if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);

  const { data, error } = await query;
  const rows = (data ?? []) as Row[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Members</h1>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="filter" value={filter} />
          <label htmlFor="q" className="sr-only">Search members</label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Search name or email"
            className="h-10 w-64 rounded-lg border border-line-strong bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          <button className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">Search</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/members?filter=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              filter === f.key ? "bg-navy text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-line-strong",
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-danger">{error.message}</p>}

      <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-canvas text-left text-xs text-muted">
            <tr>
              <th className="px-5 py-3 font-semibold">Member</th>
              <th className="px-3 py-3 font-semibold">Type</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">Joined</th>
              <th className="px-5 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-muted">No members found.</td>
              </tr>
            )}
            {rows.map((m) => (
              <tr key={m.id} className="border-t border-line align-middle">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={m.full_name} email={m.email} src={m.avatar_url} size={36} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-ink">{m.full_name || "—"}</span>
                        {m.is_verified && <VerifiedTick size={16} />}
                        {m.is_admin && <Badge tone="brand">Admin</Badge>}
                      </div>
                      <span className="truncate text-xs text-muted">{m.email}</span>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 capitalize text-ink-2">{m.role ?? "Not chosen"}</td>
                <td className="px-3 py-3">
                  {m.status === "suspended" ? <Badge tone="danger">Suspended</Badge> : <Badge tone="success">Active</Badge>}
                </td>
                <td className="px-3 py-3 text-muted">
                  {new Date(m.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className="px-5 py-3">
                  {!m.is_admin && (
                    <div className="flex items-center justify-end gap-2">
                      {m.role === "expert" && (
                        <form action={setVerified}>
                          <input type="hidden" name="profileId" value={m.id} />
                          <input type="hidden" name="value" value={m.is_verified ? "false" : "true"} />
                          <button
                            className={cn(
                              "h-8 rounded-lg px-3 text-xs font-semibold",
                              m.is_verified
                                ? "bg-white text-ink-2 ring-1 ring-line-strong hover:bg-canvas"
                                : "bg-brand text-white hover:bg-brand-hover",
                            )}
                          >
                            {m.is_verified ? "Remove tick" : "Give blue tick"}
                          </button>
                        </form>
                      )}
                      {m.status === "active" ? (
                        <details className="relative">
                          <summary className="flex h-8 cursor-pointer list-none items-center rounded-lg px-3 text-xs font-semibold text-danger ring-1 ring-line-strong hover:bg-danger-soft [&::-webkit-details-marker]:hidden">
                            Suspend
                          </summary>
                          <form
                            action={setStatus}
                            className="absolute right-0 z-10 mt-2 flex w-72 flex-col gap-2 rounded-card border border-line bg-white p-3 shadow-lg"
                          >
                            <input type="hidden" name="profileId" value={m.id} />
                            <input type="hidden" name="status" value="suspended" />
                            <label htmlFor={`reason-${m.id}`} className="text-xs font-semibold text-ink-2">
                              Reason (required, logged)
                            </label>
                            <input
                              id={`reason-${m.id}`}
                              name="reason"
                              required
                              minLength={5}
                              className="h-9 rounded-lg border border-line-strong px-2.5 text-sm focus:border-brand focus:outline-none"
                            />
                            <button className="h-9 rounded-lg bg-danger text-xs font-semibold text-white">Suspend account</button>
                          </form>
                        </details>
                      ) : (
                        <form action={setStatus}>
                          <input type="hidden" name="profileId" value={m.id} />
                          <input type="hidden" name="status" value="active" />
                          <input type="hidden" name="reason" value="Reactivated by admin" />
                          <button className="h-8 rounded-lg px-3 text-xs font-semibold text-ink-2 ring-1 ring-line-strong hover:bg-canvas">
                            Reactivate
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Showing up to 100 members, newest first. Every action is recorded in the audit log.</p>
    </div>
  );
}
