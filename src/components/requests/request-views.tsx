import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedTick } from "@/components/ui/badge";
import { InstitutionMark } from "@/components/institution/institution-search";
import { ChevronRight } from "@/components/app/icons";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { DECLINE_REASONS, REQUEST_STATUS, formatDay, formatInr, timeAgo } from "@/lib/request-constants";
import { displayName } from "@/lib/names";
import { cn } from "@/lib/cn";

export type RequestRow = {
  id: string;
  status: string;
  engagement_type: string;
  topic: string;
  mode: string;
  preferred_date: string | null;
  date_note: string | null;
  created_at: string;
  responded_at: string | null;
  other_name: string | null;
  other_sub: string | null;
  other_avatar: string | null;
  other_verified: boolean | null;
  other_slug: string | null;
};

export type RequestDetail = {
  id: string;
  status: string;
  viewer: "expert" | "institution";
  engagement_type: string;
  topic: string;
  details: string | null;
  mode: string;
  location: string | null;
  preferred_date: string | null;
  date_note: string | null;
  duration: string | null;
  audience: string | null;
  audience_size: number | null;
  fee_offered_inr: number | null;
  expert_message: string | null;
  decline_reason: string | null;
  decline_note: string | null;
  created_at: string;
  responded_at: string | null;
  closed_at: string | null;
  institution: { name: string; city: string | null; slug: string | null; logo_url: string | null; is_partner: boolean } | null;
  requester: { name: string | null; designation: string | null; email: string | null; phone: string | null } | null;
  expert: { name: string | null; slug: string; avatar_url: string | null; is_verified: boolean; headline: string | null; email: string | null; phone: string | null } | null;
};

export function StatusBadge({ status }: { status: string }) {
  const s = REQUEST_STATUS[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function whenText(r: { preferred_date: string | null; date_note: string | null }) {
  return [formatDay(r.preferred_date), r.date_note].filter(Boolean).join(" · ") || "Date to be agreed";
}

/** Requests as a tappable list (inbox style). */
export function RequestList({ rows, base, side }: { rows: RequestRow[]; base: string; side: "expert" | "institution" }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {rows.map((r) => {
        const fresh = r.status === "sent";
        return (
          <li key={r.id}>
            <Link href={`${base}/${r.id}`} className={cn("flex items-center gap-3.5 px-4 py-4 hover:bg-canvas/60 sm:px-5", fresh && side === "expert" && "bg-brand-soft/40")}>
              {side === "expert" ? (
                <InstitutionMark name={r.other_name ?? "Institution"} src={r.other_avatar} size={48} />
              ) : (
                <Avatar name={r.other_name} email={r.other_slug ?? "x"} src={r.other_avatar} size={48} />
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className={cn("truncate text-[15px] text-ink", fresh ? "font-semibold" : "font-medium")}>
                    {side === "expert" ? r.other_name : (displayName(r.other_name) ?? "Expert")}
                  </span>
                  {side === "institution" && r.other_verified && <VerifiedTick size={16} />}
                </span>
                <span className="block truncate text-sm text-ink-2">
                  {labelFor(ENGAGEMENT_TYPES, r.engagement_type)}: {r.topic}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                  <StatusBadge status={r.status} />
                  <span>{whenText(r)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeAgo(r.created_at)}</span>
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-subtle" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The request's facts, as both sides see them. */
export function RequestFacts({ r }: { r: RequestDetail }) {
  const rows: [string, React.ReactNode][] = [
    ["Type", labelFor(ENGAGEMENT_TYPES, r.engagement_type)],
    ["When", whenText(r)],
    ["Format", r.mode === "online" ? "Online" : `In person${r.location ? ` · ${r.location}` : ""}`],
    ["Duration", r.duration],
    ["Audience", [r.audience, r.audience_size ? `about ${r.audience_size.toLocaleString("en-IN")} people` : null].filter(Boolean).join(", ") || null],
    ["Fee offered", r.fee_offered_inr != null ? formatInr(r.fee_offered_inr) : "To be discussed"],
  ];
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <p className="text-sm font-medium text-muted">{labelFor(ENGAGEMENT_TYPES, r.engagement_type)}</p>
      <h1 className="mt-0.5 text-xl font-bold tracking-tight text-ink sm:text-2xl">{r.topic}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
        <StatusBadge status={r.status} />
        <span>Sent {timeAgo(r.created_at)}</span>
      </div>
      <dl className="mt-5 grid gap-x-6 gap-y-3.5 border-t border-line pt-5 sm:grid-cols-2">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="text-[15px] font-medium text-ink">{v}</dd>
            </div>
          ))}
      </dl>
      {r.details && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-sm text-muted">Details</p>
          <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{r.details}</p>
        </div>
      )}
      {r.status === "declined" && (
        <div className="mt-5 rounded-xl bg-canvas p-4">
          <p className="text-sm font-semibold text-ink">
            Reason: {DECLINE_REASONS.find((d) => d.key === r.decline_reason)?.label ?? "Not given"}
          </p>
          {r.decline_note && <p className="mt-1 whitespace-pre-line text-[15px] text-ink-2">{r.decline_note}</p>}
        </div>
      )}
      {r.expert_message && r.status !== "declined" && (
        <div className="mt-5 rounded-xl bg-success-soft/60 p-4">
          <p className="text-sm font-semibold text-ink">Message from {displayName(r.expert?.name)?.split(" ")[0] ?? "the expert"}</p>
          <p className="mt-1 whitespace-pre-line text-[15px] text-ink-2">{r.expert_message}</p>
        </div>
      )}
    </section>
  );
}

/** Contact card: shown once the expert accepts. */
export function ContactCard({ title, name, sub, email, phone }: { title: string; name: string; sub?: string | null; email: string | null; phone: string | null }) {
  return (
    <section className="rounded-2xl border border-success/30 bg-white p-5 sm:p-6">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-[15px] font-semibold text-ink">{name}</p>
      {sub && <p className="text-sm text-muted">{sub}</p>}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {email && (
          <a href={`mailto:${email}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">
            Email {email}
          </a>
        )}
        {phone && (
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas">
            Call {phone}
          </a>
        )}
      </div>
    </section>
  );
}

/** Tabs at the top of the Requests screen. */
export function RequestTabs({ base, current, counts }: { base: string; current: string; counts: Record<string, number> }) {
  const tabs = [
    { key: "open", label: "Waiting" },
    { key: "accepted", label: "Accepted" },
    { key: "closed", label: "Past" },
  ];
  return (
    <nav aria-label="Request status" className="flex gap-2 overflow-x-auto">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          aria-current={current === t.key ? "page" : undefined}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold",
            current === t.key ? "bg-navy text-white" : "border border-line-strong bg-white text-ink-2 hover:bg-canvas",
          )}
        >
          {t.label}
          {counts[t.key] ? <span className="tabular-nums opacity-80">{counts[t.key]}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function splitByTab(rows: RequestRow[]) {
  return {
    open: rows.filter((r) => r.status === "sent"),
    accepted: rows.filter((r) => r.status === "accepted"),
    closed: rows.filter((r) => ["declined", "withdrawn", "completed"].includes(r.status)),
  };
}
