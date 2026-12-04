import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { setVerified } from "@/app/admin/actions";
import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedTick } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Experts" };

type Row = {
  profile_id: string;
  slug: string;
  membership_status: "pending_payment" | "active";
  membership_paid_at: string | null;
  headline: string | null;
  city: string | null;
  industry: string | null;
  years_experience: number | null;
  skills: string[];
  teaching_topics: string[];
  is_public: boolean;
  resume_path: string | null;
  created_at: string;
  profile: { email: string; full_name: string | null; avatar_url: string | null; is_verified: boolean; status: string } | null;
};

const FILTERS = [
  { key: "active", label: "Paid" },
  { key: "pending_payment", label: "Not paid yet" },
  { key: "all", label: "All" },
] as const;

export default async function ExpertsPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const { filter = "active", q = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("expert_profiles")
    .select(
      "profile_id, slug, membership_status, membership_paid_at, headline, city, industry, years_experience, skills, teaching_topics, is_public, resume_path, created_at, profile:profiles!expert_profiles_profile_id_fkey(email, full_name, avatar_url, is_verified, status)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter === "active" || filter === "pending_payment") query = query.eq("membership_status", filter);

  const term = q.replace(/[,()%*{}"]/g, " ").trim();
  if (term) query = query.or(`headline.ilike.%${term}%,industry.ilike.%${term}%,city.ilike.%${term}%`);

  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  // Short-lived links so admins can open resumes (bucket is private).
  const paths = rows.map((r) => r.resume_path).filter((p): p is string => !!p);
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data: urls } = await supabase.storage.from("resumes").createSignedUrls(paths, 600);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Experts</h1>
          <p className="mt-1 text-sm text-muted">{rows.length} shown</p>
        </div>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="filter" value={filter} />
          <label htmlFor="q" className="sr-only">Search experts</label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Headline, industry, city"
            className="h-10 w-64 rounded-lg border border-line-strong bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          <button className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">Search</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/experts?filter=${f.key}`}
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

      <ul className="flex flex-col gap-3">
        {rows.length === 0 && (
          <li className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">No experts found.</li>
        )}
        {rows.map((r) => (
          <li key={r.profile_id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-5 shadow-card sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 gap-3">
              <Avatar name={r.profile?.full_name ?? null} email={r.profile?.email ?? "?"} src={r.profile?.avatar_url} size={44} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-ink">{r.profile?.full_name || "—"}</span>
                  {r.profile?.is_verified && <VerifiedTick size={16} />}
                  {r.membership_status === "active" ? <Badge tone="success">Paid</Badge> : <Badge tone="warn">Not paid</Badge>}
                  {r.profile?.status === "suspended" && <Badge tone="danger">Suspended</Badge>}
                </div>
                <p className="truncate text-sm text-muted">{r.profile?.email}</p>
                {r.headline && <p className="mt-1 text-sm text-ink-2">{r.headline}</p>}
                <p className="mt-1 text-xs text-muted">
                  {[r.industry, r.city, r.years_experience != null ? `${r.years_experience} yrs` : null, `${r.skills.length} skills`, `${r.teaching_topics.length} topics`]
                    .filter(Boolean)
                    .join(" · ")}
                  {r.membership_paid_at &&
                    ` · paid ${new Date(r.membership_paid_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {r.membership_status === "active" && r.is_public && (
                <Link href={`/e/${r.slug}`} target="_blank" className="h-8 rounded-lg px-3 text-xs font-semibold leading-8 text-ink-2 ring-1 ring-line-strong hover:bg-canvas">
                  Profile ↗
                </Link>
              )}
              {r.resume_path && signed.get(r.resume_path) && (
                <a href={signed.get(r.resume_path)} target="_blank" rel="noreferrer" className="h-8 rounded-lg px-3 text-xs font-semibold leading-8 text-ink-2 ring-1 ring-line-strong hover:bg-canvas">
                  Resume ↗
                </a>
              )}
              <form action={setVerified}>
                <input type="hidden" name="profileId" value={r.profile_id} />
                <input type="hidden" name="value" value={r.profile?.is_verified ? "false" : "true"} />
                <button
                  className={cn(
                    "h-8 rounded-lg px-3 text-xs font-semibold",
                    r.profile?.is_verified ? "bg-white text-ink-2 ring-1 ring-line-strong hover:bg-canvas" : "bg-brand text-white hover:bg-brand-hover",
                  )}
                >
                  {r.profile?.is_verified ? "Remove tick" : "Give blue tick"}
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
