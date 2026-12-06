import type { Metadata } from "next";
import Link from "next/link";
import { requireActiveInstitution } from "@/lib/institution";
import { createClient } from "@/lib/supabase/server";
import { RequestList, RequestTabs, splitByTab, type RequestRow } from "@/components/requests/request-views";
import { InboxIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Requests" };

export default async function InstitutionRequests({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireActiveInstitution();
  const { tab: raw } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_requests", { p_scope: "institution" });
  const groups = splitByTab((data ?? []) as RequestRow[]);
  const tab = raw === "accepted" || raw === "closed" ? raw : "open";
  const rows = groups[tab];
  const total = groups.open.length + groups.accepted.length + groups.closed.length;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Requests</h1>
        <p className="mt-1 text-[15px] text-muted">Requests your team has sent. Everyone in your team sees the same list.</p>
      </div>
      {total > 0 && (
        <RequestTabs base="/institution/requests" current={tab} counts={{ open: groups.open.length, accepted: groups.accepted.length, closed: groups.closed.length }} />
      )}
      {rows.length > 0 ? (
        <RequestList rows={rows} base="/institution/requests" side="institution" />
      ) : (
        <section className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
            <InboxIcon className="size-8" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-ink">{total === 0 ? "No requests yet" : "Nothing here"}</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
            {total === 0
              ? "Find an expert and tap Send request. You'll get an email when they reply."
              : tab === "open"
                ? "No requests are waiting for a reply."
                : "Requests will show here as experts reply."}
          </p>
          {total === 0 && (
            <Link href="/institution/experts" className="mt-5 inline-flex h-10 items-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">
              Find experts
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
