import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { MapPinIcon } from "@/components/app/icons";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { displayName } from "@/lib/names";
import { RequestButton } from "@/components/institution/request-button";
import { SaveButton, type ListState } from "@/components/institution/save-button";

export type ExpertHit = {
  profile_id: string;
  slug: string;
  full_name: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  headline: string | null;
  current_title: string | null;
  current_company: string | null;
  city: string | null;
  state: string | null;
  industry: string | null;
  years_experience: number | null;
  skills: string[];
  teaching_topics: string[];
  engagement_types: string[];
  delivery_modes: string[];
};

/** One expert in search results or a saved list. */
export function ExpertCard({
  e,
  lists,
  openRequestId,
  highlight = [],
}: {
  e: ExpertHit;
  lists: ListState[];
  openRequestId?: string | null;
  /** Words from the search, to show matching topics first. */
  highlight?: string[];
}) {
  const name = displayName(e.full_name) ?? "InEdX expert";
  const line = e.headline || [e.current_title, e.current_company].filter(Boolean).join(" at ");
  const words = highlight.map((w) => w.toLowerCase());
  const topics = [...e.teaching_topics, ...e.skills.filter((s) => !e.teaching_topics.includes(s))]
    .sort((a, b) => Number(words.some((w) => b.toLowerCase().includes(w))) - Number(words.some((w) => a.toLowerCase().includes(w))))
    .slice(0, 5);
  const href = `/institution/experts/${e.slug}`;

  return (
    <article className="surface relative flex gap-3.5 p-4 transition-shadow hover:shadow-[0_4px_16px_rgb(16_24_40/0.08)] sm:gap-4 sm:p-5">
      <Link href={href} className="shrink-0" tabIndex={-1} aria-hidden="true">
        <Avatar name={e.full_name} email={e.slug} src={e.avatar_url} size={64} className="sm:size-20!" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5">
            <Link href={href} className="truncate text-[17px] font-bold tracking-tight text-ink hover:underline">
              {name}
            </Link>
            {e.is_verified && <VerifiedTick size={18} />}
          </h3>
          {line && <p className="line-clamp-2 text-[15px] leading-snug text-ink-2">{line}</p>}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
            {(e.city || e.state) && (
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="size-4" />
                {[e.city, e.state].filter(Boolean).join(", ")}
              </span>
            )}
            {e.years_experience ? <span>{e.years_experience}+ yrs</span> : null}
            {e.delivery_modes.length > 0 && <span>{e.delivery_modes.map((m) => (m === "online" ? "Online" : "In person")).join(" · ")}</span>}
          </p>
        </div>
        {topics.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Topics and skills">
            {topics.map((t) => (
              <li
                key={t}
                className={
                  words.some((w) => w && t.toLowerCase().includes(w))
                    ? "rounded-full bg-brand-soft px-2.5 py-1 text-[13px] font-semibold text-brand"
                    : "rounded-full bg-canvas px-2.5 py-1 text-[13px] font-medium text-ink-2"
                }
              >
                {t}
              </li>
            ))}
          </ul>
        )}
        {e.engagement_types.length > 0 && (
          <p className="text-sm text-muted">
            <span className="font-medium text-ink-2">Available for:</span>{" "}
            {e.engagement_types.slice(0, 4).map((t) => labelFor(ENGAGEMENT_TYPES, t)).join(", ")}
            {e.engagement_types.length > 4 ? ` +${e.engagement_types.length - 4}` : ""}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <RequestButton
            size="sm"
            expert={{ id: e.profile_id, name, engagement_types: e.engagement_types, delivery_modes: e.delivery_modes }}
            pendingRequestId={openRequestId}
          />
          <Link href={href} className="inline-flex h-9 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
            View profile
          </Link>
          <span className="ml-auto">
            <SaveButton expertId={e.profile_id} expertName={name} lists={lists} />
          </span>
        </div>
      </div>
    </article>
  );
}
