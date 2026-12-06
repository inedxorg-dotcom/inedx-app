import type { Metadata } from "next";
import Link from "next/link";
import { requireExpert } from "@/lib/expert";
import { createClient } from "@/lib/supabase/server";
import { RequestList, RequestTabs, splitByTab, type RequestRow } from "@/components/requests/request-views";
import { InboxIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Requests" };

export default async function ExpertRequests({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { expert } = await requireExpert();
  const { tab: raw } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("list_requests", { p_scope: "expert" });
  const groups = splitByTab((data ?? []) as RequestRow[]);
  const tab = raw === "accepted" || raw === "closed" ? raw : "open";
  const rows = groups[tab];
  const total = groups.open.length + groups.accepted.length + groups.closed.length;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Requests</h1>
        <p className="mt-1 text-[15px] text-muted">Invitations from verified institutions for lectures, workshops, FDPs and more.</p>
      </div>

      {total > 0 && (
        <RequestTabs base="/expert/requests" current={tab} counts={{ open: groups.open.length, accepted: groups.accepted.length, closed: groups.closed.length }} />
      )}

      {rows.length > 0 ? (
        <RequestList rows={rows} base="/expert/requests" side="expert" />
      ) : (
        <section className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
            <InboxIcon className="size-8" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-ink">
            {total === 0 ? "No requests yet" : tab === "open" ? "You're all caught up" : "Nothing here yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
            {total === 0
              ? "When a verified institution invites you, it shows here and we email you. Clear teaching topics help institutions find you."
              : "New requests will show here."}
          </p>
          {total === 0 && (
            <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Link
                href="/expert/profile#teaching"
                className="inline-flex h-10 items-center justify-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Update teaching topics
              </Link>
              {!expert.is_public && (
                <Link
                  href="/expert/profile#link"
                  className="inline-flex h-10 items-center justify-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas"
                >
                  Make profile public
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
