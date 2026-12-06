import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_MODES, ENGAGEMENT_TYPES, HIGHLIGHT_KINDS, formatMonth, labelFor } from "@/lib/expert";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { HeroCover } from "@/components/expert/profile-hero";
import { BriefcaseIcon, MapPinIcon } from "@/components/app/icons";
import { ReadMore } from "@/components/ui/read-more";
import { displayName } from "@/lib/names";
import { dateRange } from "@/lib/dates";

/** An expert's public profile, as the public page and verified institutions see it. Never includes contact details or fees. */
export type PublicExpert = {
  profile_id?: string;
  slug: string;
  full_name: string | null;
  avatar_url: string | null;
  cover_url?: string | null;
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

/** Loads a public profile by its link. Returns null when the profile is hidden or not active. */
export const loadPublicExpert = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_expert", { p_slug: slug });
  return (data as PublicExpert | null) ?? null;
});

/** The main column: intro card and all profile sections. */
export function ExpertProfileMain({ e, actions }: { e: PublicExpert; actions?: React.ReactNode }) {
  const place = [e.city, e.state].filter(Boolean).join(", ");
  const name = displayName(e.full_name) ?? "InEdX expert";
  const current = [e.current_title, e.current_company].filter(Boolean).join(" at ");
  const formats = e.delivery_modes.map((m) => labelFor(DELIVERY_MODES, m)).join(" & ");
  const offers = e.engagement_types.map((t) => labelFor(ENGAGEMENT_TYPES, t));
  return (
    <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
      <section className="surface overflow-hidden">
        <HeroCover src={e.cover_url} className="h-28 sm:h-40" />
        <div className="flex flex-col px-5 pb-6 sm:px-7">
          <div className="relative z-10 -mt-14 w-fit rounded-full sm:-mt-[72px]">
            <Avatar name={e.full_name} email={e.slug} src={e.avatar_url} size={120} className="ring-[5px] ring-white sm:hidden" />
            <Avatar name={e.full_name} email={e.slug} src={e.avatar_url} size={144} className="hidden ring-[5px] ring-white sm:flex" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-ink sm:text-[32px]">{name}</h1>
            {e.is_verified && <VerifiedTick size={24} />}
          </div>
          {e.headline && <p className="mt-1.5 text-[17px] leading-snug text-ink-2">{e.headline}</p>}
          {current && current !== e.headline && <p className="mt-1 text-[15px] text-muted">{current}</p>}

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
            {place && (
              <li className="inline-flex items-center gap-1.5">
                <MapPinIcon className="size-4" />
                {place}
              </li>
            )}
            {e.years_experience ? (
              <li className="inline-flex items-center gap-1.5">
                <BriefcaseIcon className="size-4" />
                {e.years_experience}+ years
              </li>
            ) : null}
            {formats && (
              <li className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 rounded-full bg-teal" />
                {formats}
              </li>
            )}
          </ul>

          {offers.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {offers.slice(0, 4).map((o) => (
                <span key={o} className="rounded-full bg-brand-soft px-3 py-1 text-[13px] font-semibold text-brand">
                  {o}
                </span>
              ))}
              {offers.length > 4 && <span className="rounded-full bg-canvas px-3 py-1 text-[13px] font-semibold text-ink-2">+{offers.length - 4} more</span>}
            </div>
          )}

          {(actions || e.linkedin_url || e.website_url) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {actions}
              {e.linkedin_url && (
                <a href={e.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
                  LinkedIn ↗
                </a>
              )}
              {e.website_url && (
                <a href={e.website_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
                  Website ↗
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {e.teaching_topics.length > 0 && (
        <Card title="Can teach">
          <Chips items={e.teaching_topics} tone="teal" />
        </Card>
      )}

      {e.about && (
        <Card title="About">
          <ReadMore text={e.about} lines={4} className="text-[15px] leading-relaxed text-ink-2" />
        </Card>
      )}

      {e.experiences.length > 0 && (
        <Card title="Experience">
          <Folded
            items={e.experiences.map((x) => (
              <Entry
                key={x.id}
                mark={x.company}
                title={x.title}
                sub={[x.company, x.employment_type].filter(Boolean).join(" · ")}
                meta={[dateRange(x.start_date, x.end_date, x.is_current), x.location].filter(Boolean).join(" · ")}
                body={x.description}
              />
            ))}
            more={(n) => `Show all ${n} experiences`}
          />
        </Card>
      )}

      {e.highlights.length > 0 && (
        <Card title="Highlights">
          <Folded
            items={e.highlights.map((h) => (
              <Entry
                key={h.id}
                mark={h.organisation || h.title}
                title={h.url ? <a href={h.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{h.title}</a> : h.title}
                sub={[labelFor(HIGHLIGHT_KINDS, h.kind), h.organisation].filter(Boolean).join(" · ")}
                meta={formatMonth(h.happened_on)}
                body={h.description}
              />
            ))}
            more={(n) => `Show all ${n} highlights`}
          />
        </Card>
      )}

      {e.education.length > 0 && (
        <Card title="Education">
          <Folded
            items={e.education.map((x) => (
              <Entry
                key={x.id}
                mark={x.institution}
                title={x.institution}
                sub={[x.degree, x.field].filter(Boolean).join(", ")}
                meta={[x.start_year, x.end_year].filter(Boolean).join(" – ")}
              />
            ))}
            more={(n) => `Show all ${n}`}
          />
        </Card>
      )}

      {e.certifications.length > 0 && (
        <Card title="Certifications">
          <Folded
            items={e.certifications.map((c) => (
              <Entry
                key={c.id}
                mark={c.issuer || c.name}
                title={c.credential_url ? <a href={c.credential_url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{c.name}</a> : c.name}
                sub={c.issuer}
                meta={formatMonth(c.issued_on)}
              />
            ))}
            more={(n) => `Show all ${n} certifications`}
          />
        </Card>
      )}

      {e.skills.length > 0 && (
        <Card title="Skills">
          <Chips items={e.skills} />
        </Card>
      )}
    </div>
  );
}

/** One row with a company/organisation mark, LinkedIn style. */
function Entry({ mark, title, sub, meta, body }: { mark: string; title: React.ReactNode; sub?: string | null; meta?: string | null; body?: string | null }) {
  return (
    <div className="flex gap-3.5 py-4 first:pt-0">
      <Mark text={mark} />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug font-semibold text-ink">{title}</p>
        {sub && <p className="text-[15px] text-ink-2">{sub}</p>}
        {meta && <p className="text-sm text-muted">{meta}</p>}
        {body && <ReadMore text={body} lines={3} className="mt-2 text-sm leading-relaxed text-ink-2" />}
      </div>
    </div>
  );
}

/** A square with the organisation's initials, coloured from its name so each one is recognisable. */
function Mark({ text }: { text: string }) {
  const words = text.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !/^(of|the|and|for|at|&)$/i.test(w));
  const letters = ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "•";
  const tones = ["bg-brand-soft text-brand", "bg-teal-soft text-teal-text", "bg-[#fdf2e9] text-[#b54708]", "bg-[#f4f0fd] text-[#6941c6]", "bg-canvas text-ink-2"];
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold ${tones[h % tones.length]}`}>
      {letters}
    </span>
  );
}

/** First few rows, the rest behind "Show all". */
function Folded({ items, more, show = 3 }: { items: React.ReactNode[]; more: (n: number) => string; show?: number }) {
  const first = items.slice(0, show);
  const rest = items.slice(show);
  return (
    <div className="divide-y divide-line">
      {first}
      {rest.length > 0 && (
        <details className="group">
          <summary className="flex h-12 cursor-pointer list-none items-center justify-center text-[15px] font-semibold text-ink-2 hover:text-brand group-open:hidden [&::-webkit-details-marker]:hidden">
            {more(items.length)} →
          </summary>
          <div className="divide-y divide-line [&>*:first-child]:pt-4">{rest}</div>
        </details>
      )}
    </div>
  );
}

/** "Available for", format, travel, languages… for the side card. */
export function ExpertWorkDetails({ e }: { e: PublicExpert }) {
  return (
    <>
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
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface px-5 pt-5 pb-1 sm:px-7 sm:pt-6 [&>*:last-child]:pb-5 sm:[&>*:last-child]:pb-6">
      <h2 className="mb-4 text-[19px] font-bold tracking-tight text-ink">{title}</h2>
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
