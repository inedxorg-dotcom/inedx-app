import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { requireActiveInstitution } from "@/lib/institution";
import { recordSearchAppearances } from "@/lib/activity";
import { getOpenRequests, getTeamLists, listsFor } from "@/lib/institution-data";
import { createClient } from "@/lib/supabase/server";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { ExpertCard, type ExpertHit } from "@/components/institution/expert-card";
import { SearchIcon } from "@/components/app/icons";
import { FilterPanel } from "@/components/institution/filter-panel";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Find experts" };

const PAGE = 20;
type Params = { q?: string; type?: string; mode?: string; city?: string; industry?: string; verified?: string; page?: string };
type Raw = { [K in keyof Params]?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function FindExperts({ searchParams }: { searchParams: Promise<Raw> }) {
  const ctx = await requireActiveInstitution();
  const raw = await searchParams;
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, one(v)])) as Params;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const type = ENGAGEMENT_TYPES.some((t) => t.key === sp.type) ? sp.type! : "";
  const mode = sp.mode === "online" || sp.mode === "in_person" ? sp.mode : "";
  const city = (sp.city ?? "").slice(0, 80);
  const industry = (sp.industry ?? "").slice(0, 80);
  const verified = sp.verified === "1";
  const page = Math.max(1, Math.min(50, Number(sp.page) || 1));

  const supabase = await createClient();
  const [{ data, error }, { data: options }, lists, open] = await Promise.all([
    supabase.rpc("search_experts", {
      p_q: q,
      p_industry: industry,
      p_city: city,
      p_mode: mode,
      p_type: type,
      p_verified: verified,
      p_limit: PAGE,
      p_offset: (page - 1) * PAGE,
    }),
    supabase.rpc("expert_filter_options"),
    getTeamLists(),
    getOpenRequests(),
  ]);
  const rows = (data ?? []) as (ExpertHit & { total: number })[];
  const total = rows[0]?.total ?? 0;
  const opts = (options ?? {}) as { industries?: string[]; cities?: string[] };
  const filtered = Boolean(q || type || mode || city || industry || verified);
  // Experts see "you appeared in a search for …" in their feed.
  if (rows.length > 0) {
    const label = q || (type ? labelFor(ENGAGEMENT_TYPES, type) : "") || industry || city;
    const ids = rows.map((r) => r.profile_id);
    after(() => recordSearchAppearances(ctx.institution.id, label, ids));
  }
  const activeCount = [type, mode, city, industry, verified ? "1" : ""].filter(Boolean).length;

  const link = (patch: Partial<Params>) => {
    const p = new URLSearchParams();
    const next = { q, type, mode, city, industry, verified: verified ? "1" : "", ...patch };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, String(v));
    const s = p.toString();
    return `/institution/experts${s ? `?${s}` : ""}`;
  };

  const select =
    "h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-[15px] text-ink focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none";

  const filters = (
    <>
      <label className="flex flex-col gap-1 text-sm font-medium text-ink-2">
        Looking for
        <select form="expert-search" name="type" defaultValue={type} className={select}>
          <option value="">Anything</option>
          {ENGAGEMENT_TYPES.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-ink-2">
        Format
        <select form="expert-search" name="mode" defaultValue={mode} className={select}>
          <option value="">Online or in person</option>
          <option value="in_person">In person</option>
          <option value="online">Online</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-ink-2">
        City
        <select form="expert-search" name="city" defaultValue={city} className={select}>
          <option value="">Any city</option>
          {(opts.cities ?? []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-ink-2">
        Industry
        <select form="expert-search" name="industry" defaultValue={industry} className={select}>
          <option value="">Any industry</option>
          {(opts.industries ?? []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2.5 py-1 text-[15px] text-ink-2">
        <input type="checkbox" form="expert-search" name="verified" value="1" defaultChecked={verified} className="size-5 accent-[#203FBE]" />
        Blue tick experts only
      </label>
    </>
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">Find experts</h1>
        <p className="mt-1 text-[15px] text-muted">Verified industry professionals for lectures, workshops, FDPs and more.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
        {/* search box: full width on every screen */}
        <form id="expert-search" action="/institution/experts" role="search" className="flex gap-2 lg:col-span-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search experts</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle" />
            <input
              name="q"
              defaultValue={q}
              type="search"
              enterKeyHint="search"
              maxLength={100}
              placeholder="Topic, skill, company or name"
              className="h-12 w-full rounded-full border border-line-strong bg-white pr-4 pl-11 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
            />
          </label>
          <button className="h-12 shrink-0 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover sm:px-7">
            Search
          </button>
        </form>

        <aside>
          <FilterPanel activeCount={activeCount}>
            {filters}
            <button form="expert-search" className="h-11 rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover lg:h-10 lg:border lg:border-brand lg:bg-white lg:text-brand lg:hover:bg-brand-soft">
              Apply filters
            </button>
            {filtered && (
              <Link href="/institution/experts" className="text-center text-sm font-semibold text-muted hover:text-ink">
                Clear all
              </Link>
            )}
          </FilterPanel>
        </aside>

        <section aria-live="polite" className="flex min-w-0 flex-col gap-3">
          {error ? (
            <p className="rounded-2xl border border-line bg-white p-6 text-muted">We couldn&apos;t load experts. Please refresh the page.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                <span className="font-medium text-ink-2">
                  {total === 0 ? "No experts found" : `${total} expert${total === 1 ? "" : "s"}`}
                  {q && <> for &ldquo;{q}&rdquo;</>}
                </span>
                {type && <Chip href={link({ type: "", page: "" })}>{labelFor(ENGAGEMENT_TYPES, type)}</Chip>}
                {mode && <Chip href={link({ mode: "", page: "" })}>{mode === "online" ? "Online" : "In person"}</Chip>}
                {city && <Chip href={link({ city: "", page: "" })}>{city}</Chip>}
                {industry && <Chip href={link({ industry: "", page: "" })}>{industry}</Chip>}
                {verified && <Chip href={link({ verified: "", page: "" })}>Blue tick</Chip>}
              </div>

              {rows.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-12 text-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <SearchIcon className="size-7" />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold text-ink">{filtered ? "No matches yet" : "Experts are joining"}</h2>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                    {filtered
                      ? "Try fewer words or remove a filter. New experts join InEdX every week."
                      : "Verified experts will appear here as they complete their profiles."}
                  </p>
                  {filtered && (
                    <Link href="/institution/experts" className="mt-4 inline-flex h-10 items-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas">
                      Clear search
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {rows.map((e) => (
                    <li key={e.profile_id}>
                      <ExpertCard e={e} lists={listsFor(lists, e.profile_id)} openRequestId={open.get(e.profile_id)} highlight={q.split(/\s+/)} />
                    </li>
                  ))}
                </ul>
              )}

              {total > PAGE && (
                <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-2">
                  <PageLink href={page > 1 ? link({ page: String(page - 1) }) : null}>Previous</PageLink>
                  <span className="text-sm text-muted">
                    Page {page} of {Math.ceil(total / PAGE)}
                  </span>
                  <PageLink href={page * PAGE < total ? link({ page: String(page + 1) }) : null}>Next</PageLink>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[13px] font-semibold text-brand hover:bg-brand/15">
      {children}
      <span aria-label="Remove filter">×</span>
    </Link>
  );
}

function PageLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  const cls = "inline-flex h-10 items-center rounded-full border px-5 text-[15px] font-semibold";
  if (!href) return <span className={cn(cls, "border-line text-subtle")}>{children}</span>;
  return (
    <Link href={href} className={cn(cls, "border-line-strong text-ink hover:bg-canvas")}>
      {children}
    </Link>
  );
}
