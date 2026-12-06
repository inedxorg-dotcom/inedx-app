import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { recordProfileView, visitorKey } from "@/lib/activity";
import { requireActiveInstitution } from "@/lib/institution";
import { getOpenRequests, getTeamLists, listsFor } from "@/lib/institution-data";
import { createClient } from "@/lib/supabase/server";
import { ExpertProfileMain, ExpertWorkDetails, loadPublicExpert } from "@/components/expert/public-profile";
import { RequestButton } from "@/components/institution/request-button";
import { SaveButton } from "@/components/institution/save-button";
import { StatusBadge, whenText } from "@/components/requests/request-views";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { displayName, firstName } from "@/lib/names";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = await loadPublicExpert(slug.toLowerCase());
  return { title: e ? (displayName(e.full_name) ?? "Expert") : "Expert" };
}

export default async function InstitutionExpertView({ params }: { params: Promise<{ slug: string }> }) {
  const ctx = await requireActiveInstitution();
  const { slug } = await params;
  const s = slug.toLowerCase();
  const supabase = await createClient();
  const [e, { data: id }, lists, open] = await Promise.all([
    loadPublicExpert(s),
    supabase.rpc("expert_id_for_slug", { p_slug: s }),
    getTeamLists(),
    getOpenRequests(),
  ]);
  if (!e || !id) notFound();
  if (await visitorKey()) {
    // The expert sees "a university in Bengaluru viewed your profile", never the name.
    after(() =>
      recordProfileView({ slug: s, viewerKey: ctx.institution.id, source: "institution", institutionId: ctx.institution.id, viewerUserId: ctx.profile.id }),
    );
  }
  const expertId = String(id);
  const name = displayName(e.full_name) ?? "InEdX expert";
  const first = firstName(e.full_name) ?? "this expert";

  const { data: past } = await supabase
    .from("engagement_requests")
    .select("id, status, engagement_type, topic, preferred_date, date_note")
    .eq("expert_id", expertId)
    .order("created_at", { ascending: false })
    .limit(5);
  const history = (past ?? []) as { id: string; status: string; engagement_type: string; topic: string; preferred_date: string | null; date_note: string | null }[];

  const expert = { id: expertId, name, engagement_types: e.engagement_types, delivery_modes: e.delivery_modes };
  const pending = open.get(expertId) ?? null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 pb-24 lg:pb-0">
      <Link href="/institution/experts" className="w-fit text-sm font-semibold text-brand hover:underline">
        ← Find experts
      </Link>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
        <ExpertProfileMain e={e} />
        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold">Work with {first}</h2>
            <ExpertWorkDetails e={e} />
            <div className="hidden flex-col gap-2 lg:flex">
              <RequestButton expert={expert} pendingRequestId={pending} className="w-full" />
              <SaveButton expertId={expertId} expertName={name} lists={listsFor(lists, expertId)} variant="full" />
            </div>
            <p className="text-xs leading-relaxed text-muted">Contact details are shared once {first} accepts your request.</p>
          </section>

          {history.length > 0 && (
            <section className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-base font-semibold">Your team&apos;s requests</h2>
              <ul className="mt-3 flex flex-col divide-y divide-line">
                {history.map((h) => (
                  <li key={h.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/institution/requests/${h.id}`} className="block hover:underline">
                      <span className="block truncate text-[15px] font-medium text-ink">{h.topic}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                        <StatusBadge status={h.status} />
                        {labelFor(ENGAGEMENT_TYPES, h.engagement_type)} · {whenText(h)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {/* phones: actions always in reach, above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 flex gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <SaveButton expertId={expertId} expertName={name} lists={listsFor(lists, expertId)} variant="full" />
        <RequestButton expert={expert} pendingRequestId={pending} className="flex-1" />
      </div>
    </div>
  );
}
