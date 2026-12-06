import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { setDirectoryStatus, updateDirectory } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Directory" };

type Row = {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  aliases: string[];
  kind: string;
  category: string | null;
  city: string | null;
  state: string | null;
  country: string;
  website: string | null;
  domains: string[];
  source: string;
  status: "approved" | "pending" | "rejected";
  is_partner: boolean;
  created_at: string;
};

const TABS = [
  { key: "pending", label: "Suggested" },
  { key: "partners", label: "Founding Partners" },
  { key: "all", label: "All" },
] as const;

export default async function DirectoryAdmin({ searchParams }: { searchParams: Promise<{ q?: string; tab?: string }> }) {
  const { q = "", tab: rawTab } = await searchParams;
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : q ? "all" : "pending";
  const supabase = await createClient();

  let query = supabase
    .from("directory")
    .select("id, slug, name, short_name, aliases, kind, category, city, state, country, website, domains, source, status, is_partner, created_at")
    .order(tab === "pending" ? "created_at" : "name", { ascending: tab !== "pending" })
    .limit(50);
  if (tab === "pending") query = query.eq("status", "pending");
  if (tab === "partners") query = query.eq("is_partner", true);
  const term = q.replace(/[,()%*]/g, " ").trim().toLowerCase();
  if (term) query = query.ilike("search_text", `%${term}%`);

  const [{ data, error }, { count: total }] = await Promise.all([
    query,
    supabase.from("directory").select("id", { count: "exact", head: true }).eq("status", "approved"),
  ]);
  const rows = (data ?? []) as Row[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Directory</h1>
          <p className="text-sm text-muted">{(total ?? 0).toLocaleString("en-IN")} institutions listed</p>
        </div>
        <form className="flex gap-2" role="search">
          <label htmlFor="q" className="sr-only">Search directory</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search name, city, short name" className="h-10 w-64 rounded-lg border border-line-strong bg-white px-3 text-sm focus:border-brand focus:outline-none" />
          <button className="h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Search</button>
        </form>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/directory?tab=${t.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", tab === t.key ? "bg-navy text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-line-strong")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-ink-2">
        Mark an institution as <strong>Founding Partner</strong> only after it has agreed in writing. Email domains let
        staff with that official email be verified automatically, so add only domains you&apos;re sure of.
      </p>

      {error && <p className="text-sm text-danger">{error.message}</p>}
      {rows.length === 0 ? (
        <div className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">
          {tab === "pending" ? "No suggestions waiting." : "Nothing found."}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white shadow-card">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">
                      {r.name} {r.short_name && <span className="font-normal text-muted">({r.short_name})</span>}
                    </span>
                    <span className="block text-sm text-muted">
                      {[r.category || r.kind, r.city, r.state, r.country !== "India" ? r.country : null].filter(Boolean).join(" · ")}
                      {r.domains.length > 0 && ` · @${r.domains.join(", @")}`}
                    </span>
                  </span>
                  {r.is_partner && <Badge tone="brand">Founding Partner</Badge>}
                  <Badge tone={r.status === "approved" ? "success" : r.status === "pending" ? "warn" : "danger"}>{r.status}</Badge>
                  <span className="text-sm font-semibold text-brand">Edit</span>
                </summary>
                <div className="border-t border-line p-4">
                  {r.status === "pending" && (
                    <div className="mb-4 flex flex-wrap gap-2">
                      <form action={setDirectoryStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value="approved" />
                        <button className="h-9 rounded-lg bg-success px-4 text-sm font-semibold text-white">Approve</button>
                      </form>
                      <form action={setDirectoryStatus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <button className="h-9 rounded-lg px-4 text-sm font-semibold text-danger ring-1 ring-line-strong">Reject</button>
                      </form>
                    </div>
                  )}
                  <form action={updateDirectory} className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="id" value={r.id} />
                    <Field label="Name" name="name" value={r.name} wide />
                    <Field label="Short name" name="short_name" value={r.short_name} />
                    <Field label="Other names (comma separated)" name="aliases" value={r.aliases.join(", ")} />
                    <label className="flex flex-col gap-1 text-xs font-semibold text-ink-2">
                      Type
                      <select name="kind" defaultValue={r.kind} className="h-9 rounded-lg border border-line-strong px-2 text-sm font-normal">
                        <option value="university">University</option>
                        <option value="college">College</option>
                        <option value="institute">Institute</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-ink-2">
                      Status
                      <select name="status" defaultValue={r.status} className="h-9 rounded-lg border border-line-strong px-2 text-sm font-normal">
                        <option value="approved">Approved</option>
                        <option value="pending">Pending</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </label>
                    <Field label="City" name="city" value={r.city} />
                    <Field label="State" name="state" value={r.state} />
                    <Field label="Country" name="country" value={r.country} />
                    <Field label="Website" name="website" value={r.website} />
                    <Field label="Official email domains (comma separated)" name="domains" value={r.domains.join(", ")} wide />
                    <label className="flex items-center gap-2 text-sm font-semibold text-ink-2 sm:col-span-2">
                      <input type="checkbox" name="is_partner" defaultChecked={r.is_partner} className="size-4 accent-[#203FBE]" />
                      Founding Partner (they agreed in writing)
                    </label>
                    <div className="flex items-center justify-between gap-3 sm:col-span-2">
                      <Link href={`/i/${r.slug}`} target="_blank" className="text-sm font-semibold text-brand hover:underline">
                        Public page ↗
                      </Link>
                      <button className="h-9 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Save</button>
                    </div>
                  </form>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({ label, name, value, wide }: { label: string; name: string; value: string | null; wide?: boolean }) {
  return (
    <label className={cn("flex flex-col gap-1 text-xs font-semibold text-ink-2", wide && "sm:col-span-2")}>
      {label}
      <input name={name} defaultValue={value ?? ""} className="h-9 rounded-lg border border-line-strong px-3 text-sm font-normal focus:border-brand focus:outline-none" />
    </label>
  );
}
