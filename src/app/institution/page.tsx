import type { Metadata } from "next";
import Link from "next/link";
import { getInstitution } from "@/lib/institution";
import { getTeamLists } from "@/lib/institution-data";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { SITE } from "@/lib/site";
import { ENGAGEMENT_TYPES } from "@/lib/expert-constants";
import { InstitutionMark } from "@/components/institution/institution-search";
import { RequestList, type RequestRow } from "@/components/requests/request-views";
import { BuildingIcon, ChevronRight, SearchIcon, UsersIcon } from "@/components/app/icons";
import { firstName } from "@/lib/names";

export const metadata: Metadata = { title: "Home" };

export default async function InstitutionHome() {
  const ctx = await getInstitution();
  if (!ctx) {
    return <p className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-5 text-muted">We couldn&apos;t load your institution. Please refresh the page.</p>;
  }
  const { institution: inst, membership, directory: d, profile } = ctx;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 sm:gap-5">
      <section className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <InstitutionMark name={inst.name} src={d?.logo_url} size={60} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            {[membership.designation, inst.city].filter(Boolean).join(" · ")}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{inst.name}</h1>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {inst.status === "verified" && <Badge tone="success">✓ Verified institution</Badge>}
            {inst.status === "pending" && <Badge tone="warn">Verification in progress</Badge>}
            {inst.status === "rejected" && <Badge tone="danger">Verification unsuccessful</Badge>}
            {d?.is_partner && <Badge tone="brand">Founding Partner</Badge>}
          </div>
        </div>
      </section>

      {inst.status === "pending" && (
        <section data-tour="inst-status" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">We&apos;re reviewing your institution</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Our team checks every institution by hand. We&apos;ll email you as soon as you&apos;re verified, and then you can
            search experts and send requests.
          </p>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <Item label="Official domain" value={`@${inst.email_domain}`} />
            <Item label="Submitted by" value={profile.full_name || profile.email} />
            <Item label="Your access" value={membership.member_role === "owner" ? "Administrator" : "Member"} />
          </dl>
        </section>
      )}

      {inst.status === "verified" && !membership.approved && (
        <section data-tour="inst-status" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Waiting for your administrator</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            {inst.name} is already on InEdX. We&apos;ve asked your institution&apos;s administrator to approve you. Once
            they do, you can search experts and send requests.
          </p>
          <Link href="/institution/team" className="mt-4 inline-flex h-10 items-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas">
            See your team
          </Link>
        </section>
      )}

      {inst.status === "rejected" && (
        <section data-tour="inst-status" className="rounded-2xl border border-danger/20 bg-danger-soft p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">We couldn&apos;t verify your institution</h2>
          {inst.review_note && <p className="mt-1.5 text-[15px] text-ink-2">Reason: {inst.review_note}</p>}
          <p className="mt-1.5 text-[15px] text-ink-2">Write to {SITE.supportEmail} and we&apos;ll help you complete verification.</p>
        </section>
      )}

      {ctx.active ? <Dashboard ctx={ctx} name={firstName(profile.full_name)} /> : null}

      <InviteCard />
    </div>
  );
}

async function Dashboard({ ctx, name }: { ctx: NonNullable<Awaited<ReturnType<typeof getInstitution>>>; name: string | null }) {
  const supabase = await createClient();
  const [{ data }, lists, team] = await Promise.all([
    supabase.rpc("list_requests", { p_scope: "institution" }),
    getTeamLists(),
    ctx.membership.member_role === "owner" ? supabase.rpc("institution_team") : Promise.resolve({ data: [] }),
  ]);
  const rows = (data ?? []) as RequestRow[];
  const waiting = rows.filter((r) => r.status === "sent").length;
  const accepted = rows.filter((r) => r.status === "accepted").length;
  const toApprove = ((team.data ?? []) as { approved: boolean }[]).filter((m) => !m.approved).length;
  const pageIncomplete = ctx.directory && (!ctx.directory.about || !ctx.directory.logo_url);

  return (
    <>
      <section data-tour="home-search" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">{name ? `Hi ${name}, who are you looking for?` : "Who are you looking for?"}</h2>
        <form action="/institution/experts" role="search" className="mt-3 flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search experts</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle" />
            <input
              name="q"
              type="search"
              enterKeyHint="search"
              maxLength={100}
              placeholder="e.g. data science, fintech, HR"
              className="h-12 w-full rounded-full border border-line-strong bg-white pr-4 pl-11 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
            />
          </label>
          <button className="h-12 shrink-0 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">Search</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {ENGAGEMENT_TYPES.slice(0, 6).map((t) => (
            <Link
              key={t.key}
              href={`/institution/experts?type=${t.key}`}
              className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink-2 hover:bg-canvas"
            >
              {t.label}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        <Stat href="/institution/requests?tab=open" value={waiting} label="Waiting for reply" />
        <Stat href="/institution/requests?tab=accepted" value={accepted} label="Accepted" />
        <Stat href="/institution/saved" value={lists.length} label={lists.length === 1 ? "Saved list" : "Saved lists"} />
      </div>

      {toApprove > 0 && (
        <Row href="/institution/team" icon={<UsersIcon className="size-5" />} title={`${toApprove} colleague${toApprove === 1 ? "" : "s"} waiting for approval`} body="Approve people who work with you." tone="warn" />
      )}
      {pageIncomplete && (
        <Row href="/institution/profile" icon={<BuildingIcon className="size-5" />} title="Complete your institution page" body="Add your logo and a short introduction. Experts see it with every request." />
      )}

      {rows.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink">Recent requests</h2>
            <Link href="/institution/requests" className="text-sm font-semibold text-brand hover:underline">
              See all
            </Link>
          </div>
          <RequestList rows={rows.slice(0, 4)} base="/institution/requests" side="institution" />
        </section>
      )}
    </>
  );
}

function Stat({ href, value, label }: { href: string; value: number; label: string }) {
  return (
    <Link href={href} className="flex flex-col gap-0.5 rounded-2xl border border-line bg-white p-4 hover:bg-canvas/60">
      <span className="text-2xl font-bold tabular-nums text-ink">{value}</span>
      <span className="text-[13px] leading-tight text-muted">{label}</span>
    </Link>
  );
}

function Row({ href, icon, title, body, tone }: { href: string; icon: React.ReactNode; title: string; body: string; tone?: "warn" }) {
  return (
    <Link href={href} className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 hover:bg-canvas/60 sm:p-5">
      <span className={tone === "warn" ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-warn-soft text-warn" : "flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="block text-sm text-muted">{body}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-subtle" />
    </Link>
  );
}

function InviteCard() {
  return (
    <Link href="/institution/invite" className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 hover:bg-canvas/60 sm:p-5">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">Invite people to InEdX</span>
        <span className="block text-sm text-muted">Share your link with other institutions and industry experts.</span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-brand">Invite</span>
    </Link>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
