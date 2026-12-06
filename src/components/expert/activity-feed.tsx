import Link from "next/link";
import { BuildingIcon, CheckCircle, EyeIcon, InboxIcon, SearchIcon, SparkIcon } from "@/components/app/icons";
import { InstitutionMark } from "@/components/institution/institution-search";
import { StatusBadge } from "@/components/requests/request-views";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { timeAgo } from "@/lib/request-constants";
import { cn } from "@/lib/cn";

export type Activity = {
  views_7d: number;
  views_prev_7d: number;
  institution_views_30d: number;
  searches_7d: number;
  feed: FeedItem[];
};

type FeedItem =
  | { kind: "institution_view"; at: string; data: { city: string | null; type: string } }
  | { kind: "public_views"; at: string; data: { count: number } }
  | { kind: "search"; at: string; data: { count: number; queries: string[] } }
  | { kind: "request"; at: string; data: { id: string; status: string; topic: string; type: string; institution: string; logo: string | null } }
  | { kind: "verified" | "joined"; at: string; data: Record<string, never> };

const TYPE_WORD: Record<string, string> = { university: "university", college: "college", institute: "institute" };

/** "Your week": three big numbers, like a creator dashboard. */
export function WeekStats({ a, waiting }: { a: Activity | null; waiting: number }) {
  const views = a?.views_7d ?? 0;
  const diff = views - (a?.views_prev_7d ?? 0);
  return (
    <section aria-label="Your week" className="grid grid-cols-3 gap-2.5 sm:gap-3">
      <Stat
        value={views}
        label="Profile views"
        note={a && (diff > 0 ? `↑ ${diff} vs last week` : "this week")}
        up={diff > 0}
      />
      <Stat value={a?.searches_7d ?? 0} label="In searches" note="this week" />
      <Stat value={waiting} label={waiting === 1 ? "Request waiting" : "Requests waiting"} note={waiting ? "Reply now" : "all caught up"} href="/expert/requests" hot={waiting > 0} />
    </section>
  );
}

function Stat({ value, label, note, href, up, hot }: { value: number; label: string; note?: string | null; href?: string; up?: boolean; hot?: boolean }) {
  const body = (
    <>
      <span className={cn("text-[28px] leading-none font-bold tracking-tight tabular-nums sm:text-[32px]", hot ? "text-brand" : "text-ink")}>
        {value.toLocaleString("en-IN")}
      </span>
      <span className="mt-2 text-[13px] leading-tight font-medium text-ink-2">{label}</span>
      {note && <span className={cn("mt-0.5 text-xs", up ? "font-semibold text-teal-text" : hot ? "font-semibold text-brand" : "text-subtle")}>{note}</span>}
    </>
  );
  const cls = cn("flex flex-col surface p-3.5 sm:p-4", hot && "ring-2 ring-brand/30");
  return href ? (
    <Link href={href} className={cn(cls, "transition active:scale-[0.98]")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Everything that happened around the expert, newest first. Only real events. */
export function ActivityFeed({ a, shareSlot }: { a: Activity | null; shareSlot?: React.ReactNode }) {
  const items = a?.feed ?? [];
  return (
    <section className="surface overflow-hidden">
      <h2 className="px-4 pt-4 pb-2 text-[17px] font-bold tracking-tight text-ink sm:px-5">Activity</h2>
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 pt-4 pb-7 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
            <SparkIcon className="size-7" />
          </span>
          <p className="mt-3 text-[15px] font-semibold text-ink">Your activity will show here</p>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">
            When institutions view your profile, find you in a search or send you a request, you&apos;ll see it here first.
          </p>
          {shareSlot && <div className="mt-4 w-full max-w-xs">{shareSlot}</div>}
        </div>
      ) : (
        <ul className="pb-1.5">
          {items.map((f, i) => (
            <li key={`${f.kind}-${f.at}-${i}`}>
              <Row f={f} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ f }: { f: FeedItem }) {
  const when = <span className="text-[13px] text-subtle">{timeAgo(f.at)}</span>;
  switch (f.kind) {
    case "request":
      return (
        <Link href={`/expert/requests/${f.data.id}`} className="flex gap-3 px-4 py-3 hover:bg-canvas/60 active:bg-canvas sm:px-5">
          <InstitutionMark name={f.data.institution} src={f.data.logo} size={44} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-snug text-ink">
              <b className="font-semibold">{f.data.institution}</b> sent you a request
            </span>
            <span className="mt-0.5 block truncate text-sm text-ink-2">
              {labelFor(ENGAGEMENT_TYPES, f.data.type)}: {f.data.topic}
            </span>
            <span className="mt-1 flex items-center gap-2">
              <StatusBadge status={f.data.status} />
              {when}
            </span>
          </span>
        </Link>
      );
    case "institution_view": {
      const what = TYPE_WORD[f.data.type] ?? "institution";
      return (
        <Item icon={<BuildingIcon className="size-5" />} tone="brand" when={when}>
          A verified {what}
          {f.data.city ? <> in <b className="font-semibold">{f.data.city}</b></> : null} viewed your profile
        </Item>
      );
    }
    case "public_views":
      return (
        <Item icon={<EyeIcon className="size-5" />} tone="neutral" when={when}>
          {f.data.count === 1 ? "Someone" : <><b className="font-semibold">{f.data.count} people</b></>} opened your profile link
        </Item>
      );
    case "search":
      return (
        <Item icon={<SearchIcon className="size-5" />} tone="teal" when={when}>
          You appeared in <b className="font-semibold">{f.data.count} institution search{f.data.count === 1 ? "" : "es"}</b>
          {f.data.queries.length > 0 && (
            <>
              {" "}for {f.data.queries.map((q, i) => (
                <span key={q}>
                  {i > 0 && ", "}&ldquo;{q}&rdquo;
                </span>
              ))}
            </>
          )}
        </Item>
      );
    case "verified":
      return (
        <Item icon={<CheckCircle className="size-5" />} tone="brand" when={when}>
          <b className="font-semibold">You got the blue tick.</b> Institutions now see you as a verified expert.
        </Item>
      );
    case "joined":
      return (
        <Item icon={<InboxIcon className="size-5" />} tone="neutral" when={when}>
          Welcome to InEdX. Your membership is active.
        </Item>
      );
  }
}

function Item({ icon, tone, when, children }: { icon: React.ReactNode; tone: "brand" | "teal" | "neutral"; when: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 px-4 py-3 sm:px-5">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          tone === "brand" && "bg-brand-soft text-brand",
          tone === "teal" && "bg-teal-soft text-teal-text",
          tone === "neutral" && "bg-canvas text-ink-2",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        <span className="block text-[15px] leading-snug text-ink">{children}</span>
        {when}
      </span>
    </div>
  );
}
