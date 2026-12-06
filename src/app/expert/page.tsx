import type { Metadata } from "next";
import Link from "next/link";
import { loadExpertBundle, profileStrength } from "@/lib/expert";
import { displayName, firstName, greeting } from "@/lib/names";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { HeroCover } from "@/components/expert/profile-hero";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { InboxIcon, CheckCircle, ChevronRight, EyeIcon, LinkIcon, SparkIcon, UploadIcon } from "@/components/app/icons";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { InstitutionMark } from "@/components/institution/institution-search";
import type { RequestRow } from "@/components/requests/request-views";

export const metadata: Metadata = { title: "Home" };

const TIPS = [
  ["Be specific about what you teach", "\"Cloud security for final-year B.Tech\" tells an institution far more than \"Cloud\"."],
  ["Show proof of teaching", "Add past guest lectures, workshops or FDPs under Highlights."],
  ["Say how you like to work", "Pick lectures, workshops, mentoring, and online or in person, under Teaching."],
];

export default async function ExpertHome() {
  const b = await loadExpertBundle();
  const { profile, expert } = b;
  const strength = profileStrength(b);
  const todo = strength.items.filter((i) => !i.done);
  const name = displayName(profile.full_name) ?? "Your name";
  const { data: reqs } = await (await createClient()).rpc("list_requests", { p_scope: "expert" });
  const waiting = ((reqs ?? []) as RequestRow[]).filter((r) => r.status === "sent");

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
      {/* desktop only: compact identity card, like LinkedIn's left rail */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 overflow-hidden rounded-2xl border border-line bg-white">
          <HeroCover className="h-14" />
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
        <header>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="text-[22px] font-bold tracking-tight text-ink sm:text-2xl">{firstName(profile.full_name) ?? "there"} 👋</h1>
        </header>

        {!expert.profile_setup_done && (
          <Link href="/expert/setup" className="group flex items-center gap-3.5 rounded-2xl border border-brand/25 bg-brand-soft p-4 active:scale-[0.99]">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <UploadIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Fill your profile from your resume</span>
              <span className="block text-sm text-ink-2">AI does the typing. You check everything before it&apos;s added.</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-brand" />
          </Link>
        )}

        {todo.length > 0 ? (
          <Card tour="home-next">
            <div className="p-4 pb-3 sm:p-5 sm:pb-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold text-ink">Complete your profile</h2>
                <span className="text-sm font-semibold text-brand tabular-nums">{strength.score}%</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${strength.score}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted">A complete profile shows institutions exactly what you offer.</p>
            </div>
            <ul className="border-t border-line">
              {todo.slice(0, 3).map((i) => (
                <li key={i.label} className="border-b border-line last:border-0">
                  <Link href={i.href} className="flex items-center gap-3 px-4 py-3.5 active:bg-canvas sm:px-5 sm:hover:bg-canvas">
                    <span className="size-5 shrink-0 rounded-full border-2 border-line-strong" aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-[15px] text-ink-2">{i.label}</span>
                    <span className="shrink-0 text-xs font-semibold text-teal-text">+{i.weight}%</span>
                    <ChevronRight className="size-4 shrink-0 text-subtle" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Card tour="home-next" className="flex items-center gap-3.5 p-4 sm:p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
              <SparkIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-ink">All-star profile</h2>
              <p className="text-sm text-muted">Every section is filled in.</p>
            </div>
            <CheckCircle className="ml-auto size-6 shrink-0 text-teal" />
          </Card>
        )}

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">Requests</h2>
            <Link href="/expert/requests" className="text-sm font-semibold text-brand">See all</Link>
          </div>
          {waiting.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {waiting.slice(0, 3).map((r) => (
                <li key={r.id}>
                  <Link href={`/expert/requests/${r.id}`} className="flex items-center gap-3.5 rounded-xl bg-brand-soft/50 p-3.5 hover:bg-brand-soft">
                    <InstitutionMark name={r.other_name ?? "Institution"} src={r.other_avatar} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{r.other_name}</span>
                      <span className="block truncate text-sm text-ink-2">
                        {labelFor(ENGAGEMENT_TYPES, r.engagement_type)}: {r.topic}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-brand">Reply</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 flex items-center gap-3.5 rounded-xl bg-canvas p-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand">
                <InboxIcon className="size-5" />
              </span>
              <p className="text-sm leading-relaxed text-ink-2">
                No new requests. When a verified institution invites you, it shows here and we email you.
              </p>
            </div>
          )}
        </Card>

        {expert.is_public ? (
          <Card className="p-4 sm:p-5">
            <div className="flex items-start gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
                <LinkIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-semibold text-ink">Share your InEdX profile</h2>
                <p className="mt-0.5 text-sm text-muted">Add it to LinkedIn and your email signature.</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <ShareProfileButton path={`/e/${expert.slug}`} name={name} label="Share" className="flex-1" />
              <Link
                href={`/e/${expert.slug}`}
                target="_blank"
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line-strong text-[15px] font-semibold text-ink active:bg-canvas"
              >
                <EyeIcon className="size-[18px]" />
                Preview
              </Link>
            </div>
          </Card>
        ) : (
          <Link href="/expert/profile#link" className="flex items-center gap-3.5 rounded-2xl border border-warn/30 bg-warn-soft p-4">
            <EyeIcon className="size-6 shrink-0 text-warn" />
            <span className="min-w-0 flex-1 text-[15px] text-ink">
              <span className="font-semibold">Your profile is hidden.</span> Make it public so institutions can find you.
            </span>
            <ChevronRight className="size-5 shrink-0 text-warn" />
          </Link>
        )}

        <Link href="/expert/invite" className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 hover:bg-canvas/60 sm:p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M18 8v6M15 11h6" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-ink">Invite people to InEdX</span>
            <span className="block text-sm text-muted">Share your link on WhatsApp, email, LinkedIn and more.</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-subtle" />
        </Link>

        <Card className="p-4 sm:p-5">
          <h2 className="text-base font-semibold text-ink">Tips for a strong profile</h2>
          <ul className="mt-3 flex flex-col gap-3.5">
            {TIPS.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                <div>
                  <p className="text-[15px] font-medium text-ink">{t}</p>
                  <p className="text-sm text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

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

function Card({ className, tour, children }: { className?: string; tour?: string; children: React.ReactNode }) {
  return (
    <section data-tour={tour} className={cn("overflow-hidden rounded-2xl border border-line bg-white", className)}>
      {children}
    </section>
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
