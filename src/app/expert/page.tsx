import type { Metadata } from "next";
import Link from "next/link";
import { loadExpertBundle, profileStrength } from "@/lib/expert";
import { displayName, firstName, greeting } from "@/lib/names";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { HeroCover } from "@/components/expert/profile-hero";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { BriefcaseIcon, ChevronRight, EyeIcon, UploadIcon } from "@/components/app/icons";
import { postedOn, type OpeningRow } from "@/lib/opening-format";
import { ActivityFeed, WeekStats, type Activity } from "@/components/expert/activity-feed";
import { createClient } from "@/lib/supabase/server";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { InstitutionMark } from "@/components/institution/institution-search";
import type { RequestRow } from "@/components/requests/request-views";

export const metadata: Metadata = { title: "Home" };

export default async function ExpertHome() {
  const b = await loadExpertBundle();
  const { profile, expert } = b;
  const strength = profileStrength(b);
  const todo = strength.items.filter((i) => !i.done);
  const name = displayName(profile.full_name) ?? "Your name";
  const supabase = await createClient();
  const [{ data: reqs }, { data: act }, { data: openRows }, { data: reads }] = await Promise.all([
    supabase.rpc("list_requests", { p_scope: "expert" }),
    supabase.rpc("expert_activity"),
    supabase.from("openings").select("id, title, body, status, created_at").eq("status", "open").order("created_at", { ascending: false }).limit(10),
    supabase.from("opening_reads").select("opening_id").eq("profile_id", profile.id),
  ]);
  const seen = new Set((reads ?? []).map((r) => r.opening_id as string));
  const newOpenings = ((openRows ?? []) as OpeningRow[]).filter((o) => !seen.has(o.id));
  const waiting = ((reqs ?? []) as RequestRow[]).filter((r) => r.status === "sent");
  const activity = (act as Activity | null) ?? null;
  const share = expert.is_public ? (
    <div className="flex gap-2">
      <ShareProfileButton path={`/e/${expert.slug}`} name={name} label="Share profile" className="flex-1" />
      <Link
        href={`/e/${expert.slug}`}
        target="_blank"
        className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink active:bg-canvas"
      >
        <EyeIcon className="size-[18px]" />
        View
      </Link>
    </div>
  ) : null;

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
      {/* desktop only: compact identity card, like LinkedIn's left rail */}
      <aside className="hidden lg:block">
        <div className="surface sticky top-24 overflow-hidden">
          <HeroCover src={expert.cover_url} className="h-14" />
          <Link href="/expert/profile" className="block px-4 pb-4 hover:bg-canvas/60">
            <div className="relative z-10 -mt-7 w-fit rounded-full">
              <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={56} className="ring-[3px] ring-white" />
            </div>
            <div className="mt-2 flex items-center gap-1">
              <p className="truncate font-semibold text-ink">{name}</p>
              {profile.is_verified && <VerifiedTick size={16} />}
            </div>
            <p className="line-clamp-2 text-sm text-muted">{expert.headline || "Add a headline"}</p>
          </Link>
          <dl className="border-t border-line text-sm">
            <Stat label="Profile strength" value={`${strength.score}%`} />
            <Stat label="Visibility" value={expert.is_public ? "Public" : "Hidden"} />
            <Stat label="Blue tick" value={profile.is_verified ? "Verified" : "Not yet"} />
          </dl>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        <header className="pt-1">
          <p className="text-[15px] text-muted">{greeting()},</p>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-ink sm:text-[30px]">{firstName(profile.full_name) ?? "there"}</h1>
        </header>

        {!expert.profile_setup_done && (
          <Link href="/expert/setup" className="group flex items-center gap-3.5 rounded-2xl bg-navy p-4 text-white transition active:scale-[0.99] sm:p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15">
              <UploadIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Fill your profile from your resume</span>
              <span className="block text-sm text-white/75">AI does the typing. You check everything.</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-white/80" />
          </Link>
        )}

        {newOpenings.slice(0, 2).map((o) => (
          <Link key={o.id} href={`/expert/openings/${o.id}`} className="group flex items-center gap-3.5 rounded-2xl bg-navy p-4 text-white transition active:scale-[0.99] sm:p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15">
              <BriefcaseIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold tracking-wide text-[#FEC84B] uppercase">New opening</span>
              <span className="block truncate text-[15px] font-semibold">{o.title}</span>
              <span className="block truncate text-sm text-white/75">Posted {postedOn(o.created_at)} · Tap to see details</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-white/80" />
          </Link>
        ))}

        <WeekStats a={activity} waiting={waiting.length} />

        {waiting.length > 0 && (
          <section className="surface overflow-hidden">
            <div className="flex items-center justify-between px-4 pt-4 pb-2 sm:px-5">
              <h2 className="text-[17px] font-bold tracking-tight text-ink">Waiting for your reply</h2>
              <Link href="/expert/requests" className="text-sm font-semibold text-brand">See all</Link>
            </div>
            <ul className="pb-1.5">
              {waiting.slice(0, 3).map((r) => (
                <li key={r.id}>
                  <Link href={`/expert/requests/${r.id}`} className="flex items-center gap-3.5 px-4 py-3 hover:bg-canvas/60 active:bg-canvas sm:px-5">
                    <InstitutionMark name={r.other_name ?? "Institution"} src={r.other_avatar} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{r.other_name}</span>
                      <span className="block truncate text-sm text-ink-2">
                        {labelFor(ENGAGEMENT_TYPES, r.engagement_type)}: {r.topic}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-brand px-3.5 py-1.5 text-sm font-semibold text-white">Reply</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!expert.is_public && (
          <Link href="/expert/profile#link" className="flex items-center gap-3.5 rounded-2xl bg-warn-soft p-4 ring-1 ring-warn/25">
            <EyeIcon className="size-6 shrink-0 text-warn" />
            <span className="min-w-0 flex-1 text-[15px] text-ink">
              <span className="font-semibold">Your profile is hidden.</span> Make it public so institutions can find you.
            </span>
            <ChevronRight className="size-5 shrink-0 text-warn" />
          </Link>
        )}

        {todo.length > 0 && (
          <Link href={todo[0].href} data-tour="home-next" className="surface flex items-center gap-4 p-4 transition active:scale-[0.99] sm:p-5">
            <Ring value={strength.score} />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold tracking-wide text-brand uppercase">Next step</span>
              <span className="mt-0.5 block text-[15px] font-semibold text-ink">{todo[0].label}</span>
              <span className="block text-sm text-muted">
                +{todo[0].weight}% · {todo.length === 1 ? "last step to an all-star profile" : `${todo.length} steps to an all-star profile`}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-subtle" />
          </Link>
        )}

        <ActivityFeed a={activity} shareSlot={share} />

        {share && (activity?.feed.length ?? 0) > 0 && (
          <section className="surface p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold text-ink">Get more views</h2>
            <p className="mt-0.5 mb-3 text-sm text-muted">Add your InEdX link to LinkedIn, WhatsApp and your email signature.</p>
            {share}
          </section>
        )}

        <Link href="/expert/invite" className="surface flex items-center gap-3.5 p-4 transition active:scale-[0.99] sm:p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M18 8v6M15 11h6" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-ink">Invite people to InEdX</span>
            <span className="block text-sm text-muted">Colleagues, and institutions you know.</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-subtle" />
        </Link>

        <p className="pb-2 text-center text-xs text-subtle">
          Active member ·{" "}
          <Link href="/expert/receipt" className="font-medium text-brand">
            View receipt
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Profile strength as a small ring. */
function Ring({ value }: { value: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex size-14 shrink-0 items-center justify-center" role="img" aria-label={`Profile ${value}% complete`}>
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-line)" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="text-sm font-bold tabular-nums text-ink">{value}%</span>
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
