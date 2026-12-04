import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_MODES, ENGAGEMENT_TYPES, HIGHLIGHT_KINDS, formatMonth, labelFor } from "@/lib/expert";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { HeroCover } from "@/components/expert/profile-hero";
import { MapPinIcon } from "@/components/app/icons";
import { displayName, firstName } from "@/lib/names";

/** "Jan 2020 – Present", "Jan 2020 – Mar 2023", "Current role" … never a dangling dash. */
function dateRange(start: string | null, end: string | null, current: boolean) {
  const from = formatMonth(start);
  const to = current ? "Present" : formatMonth(end);
  if (from && to) return `${from} – ${to}`;
  if (from) return from;
  if (to) return current ? "Current role" : to;
  return null;
}

type PublicExpert = {
  slug: string;
  full_name: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  headline: string | null;
  about: string | null;
  current_title: string | null;
  current_company: string | null;
  city: string | null;
  state: string | null;
  industry: string | null;
  years_experience: number | null;
  linkedin_url: string | null;
  website_url: string | null;
  skills: string[];
  teaching_topics: string[];
  languages: string[];
  engagement_types: string[];
  delivery_modes: string[];
  travel_cities: string[];
  availability: string | null;
  experiences: { id: string; title: string; company: string; employment_type: string | null; location: string | null; start_date: string | null; end_date: string | null; is_current: boolean; description: string | null }[];
  education: { id: string; institution: string; degree: string | null; field: string | null; start_year: number | null; end_year: number | null }[];
  certifications: { id: string; name: string; issuer: string | null; issued_on: string | null; credential_url: string | null }[];
  highlights: { id: string; kind: string; title: string; organisation: string | null; happened_on: string | null; url: string | null; description: string | null }[];
};

const load = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_expert", { p_slug: slug });
  return (data as PublicExpert | null) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = await load(slug);
  if (!e) return { title: "Profile not found" };
  const name = displayName(e.full_name) ?? "InEdX expert";
  const description =
    e.headline || [e.current_title, e.current_company].filter(Boolean).join(" at ") || "Industry expert on InEdX";
  return {
    title: `${name} · Industry expert`,
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title: `${name} · InEdX expert`,
      description,
      type: "profile",
      images: e.avatar_url ? [{ url: e.avatar_url }] : undefined,
    },
  };
}

export default async function PublicProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await load(slug.toLowerCase());
  if (!e) notFound();

  const place = [e.city, e.state].filter(Boolean).join(", ");
  const name = displayName(e.full_name) ?? "InEdX expert";
  const current = [e.current_title, e.current_company].filter(Boolean).join(" at ");

  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="InEdX">
            <Logo height={24} />
          </Link>
          <Link href="/signup?as=expert" className="text-sm font-semibold text-brand hover:underline">
            Join as an expert
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-5 px-4 pt-5 pb-6 sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6 lg:pb-12">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="overflow-hidden rounded-2xl border border-line bg-white">
            <HeroCover className="h-24 sm:h-32" />
            <div className="flex flex-col gap-3 px-5 pb-6 sm:px-6">
              <div className="relative z-10 -mt-12 w-fit rounded-full sm:-mt-14">
                <Avatar name={e.full_name} email={e.slug} src={e.avatar_url} size={104} className="ring-4 ring-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{name}</h1>
                  {e.is_verified && <VerifiedTick size={22} />}
                </div>
                {e.headline && <p className="mt-1 text-base leading-snug text-ink-2">{e.headline}</p>}
                {current && current !== e.headline && <p className="mt-1.5 text-sm text-ink-2">{current}</p>}
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  {place && (
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="size-4" />
                      {place}
                    </span>
                  )}
                  {e.years_experience ? <span>{e.years_experience}+ years experience</span> : null}
                </p>
              </div>
              {(e.linkedin_url || e.website_url) && (
                <div className="flex flex-wrap gap-2">
                  {e.linkedin_url && (
                    <a href={e.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
                      LinkedIn ↗
                    </a>
                  )}
                  {e.website_url && (
                    <a href={e.website_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
                      Website ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>

          {e.about && (
            <Card title="About">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{e.about}</p>
            </Card>
          )}

          {e.teaching_topics.length > 0 && (
            <Card title="Can teach">
              <Chips items={e.teaching_topics} tone="teal" />
            </Card>
          )}

          {e.experiences.length > 0 && (
            <Card title="Experience">
              <ul className="flex flex-col divide-y divide-line">
                {e.experiences.map((x) => (
                  <li key={x.id} className="py-4 first:pt-0 last:pb-0">
                    <p className="font-semibold text-ink">{x.title}</p>
                    <p className="text-[15px] text-ink-2">{[x.company, x.employment_type].filter(Boolean).join(" · ")}</p>
                    <p className="text-sm text-muted">
                      {[
                        dateRange(x.start_date, x.end_date, x.is_current),
                        x.location,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {x.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2">{x.description}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {e.highlights.length > 0 && (
            <Card title="Highlights">
              <ul className="flex flex-col divide-y divide-line">
                {e.highlights.map((h) => (
                  <li key={h.id} className="py-3.5 first:pt-0 last:pb-0">
                    <p className="font-semibold text-ink">
                      {h.url ? (
                        <a href={h.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
                          {h.title}
                        </a>
                      ) : (
                        h.title
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {[labelFor(HIGHLIGHT_KINDS, h.kind), h.organisation, formatMonth(h.happened_on)].filter(Boolean).join(" · ")}
                    </p>
                    {h.description && <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{h.description}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {e.education.length > 0 && (
            <Card title="Education">
              <ul className="flex flex-col gap-4">
                {e.education.map((x) => (
                  <li key={x.id}>
                    <p className="font-semibold text-ink">{x.institution}</p>
                    <p className="text-[15px] text-ink-2">{[x.degree, x.field].filter(Boolean).join(", ")}</p>
                    {(x.start_year || x.end_year) && (
                      <p className="text-sm text-muted">{[x.start_year, x.end_year].filter(Boolean).join(" – ")}</p>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {e.certifications.length > 0 && (
            <Card title="Certifications">
              <ul className="flex flex-col gap-3">
                {e.certifications.map((c) => (
                  <li key={c.id}>
                    <p className="font-semibold text-ink">
                      {c.credential_url ? (
                        <a href={c.credential_url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
                          {c.name}
                        </a>
                      ) : (
                        c.name
                      )}
                    </p>
                    <p className="text-sm text-muted">{[c.issuer, formatMonth(c.issued_on)].filter(Boolean).join(" · ")}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {e.skills.length > 0 && (
            <Card title="Skills">
              <Chips items={e.skills} />
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <section id="work-with" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-6">
            <h2 className="text-base font-semibold">Work with {firstName(e.full_name) ?? "this expert"}</h2>
            {e.engagement_types.length > 0 && (
              <Detail label="Available for">
                <ul className="flex flex-col gap-1">
                  {e.engagement_types.map((t) => (
                    <li key={t}>{labelFor(ENGAGEMENT_TYPES, t)}</li>
                  ))}
                </ul>
              </Detail>
            )}
            {e.delivery_modes.length > 0 && (
              <Detail label="Format">{e.delivery_modes.map((m) => labelFor(DELIVERY_MODES, m)).join(" and ")}</Detail>
            )}
            {e.travel_cities.length > 0 && <Detail label="Can travel to">{e.travel_cities.map((c) => displayName(c)).join(", ")}</Detail>}
            {e.languages.length > 0 && <Detail label="Languages">{e.languages.map((l) => displayName(l)).join(", ")}</Detail>}
            {e.availability && <Detail label="Availability">{e.availability}</Detail>}
            {e.industry && <Detail label="Industry">{e.industry}</Detail>}
            <Link
              href="/signup?as=institution"
              className="flex h-11 items-center justify-center rounded-full bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Invite to your institution
            </Link>
            <p className="text-xs leading-relaxed text-muted">
              Verified institutions can request a session through InEdX. Contact details are shared only when the expert
              accepts.
            </p>
          </section>
        </aside>
      </main>

      {/* phone: invite button always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <Link
          href="/signup?as=institution"
          className="flex h-12 items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white"
        >
          Invite {firstName(e.full_name) ?? "this expert"} to your institution
        </Link>
      </div>

      <footer className="pt-4 pb-28 text-center text-sm text-muted lg:py-8">
        <Link href="/" className="hover:text-ink">
          InEdX
        </Link>{" "}
        · Where industry leaders shape tomorrow&apos;s workforce
      </footer>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Chips({ items, tone = "brand" }: { items: string[]; tone?: "brand" | "teal" }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((s) => (
        <span
          key={s}
          className={
            tone === "teal"
              ? "rounded-full bg-teal-soft px-3 py-1.5 text-sm font-medium text-teal-text"
              : "rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand"
          }
        >
          {s}
        </span>
      ))}
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 text-[15px]">
      <span className="text-sm text-muted">{label}</span>
      <div className="text-ink-2">{children}</div>
    </div>
  );
}
