import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireExpert } from "@/lib/expert";
import { createClient } from "@/lib/supabase/server";
import { ContactCard, RequestFacts, type RequestDetail } from "@/components/requests/request-views";
import { ReplyPanel } from "@/components/requests/reply-panel";
import { InstitutionMark } from "@/components/institution/institution-search";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Request" };

export default async function ExpertRequest({ params }: { params: Promise<{ id: string }> }) {
  await requireExpert();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_request", { p_id: id });
  const r = data as RequestDetail | null;
  if (!r || r.viewer !== "expert") notFound();

  const inst = r.institution;
  const contactOpen = r.status === "accepted" || r.status === "completed";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 pb-24 sm:gap-5 lg:pb-0">
      <Link href="/expert/requests" className="w-fit text-sm font-semibold text-brand hover:underline">
        ← All requests
      </Link>

      <section className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <InstitutionMark name={inst?.name ?? "Institution"} src={inst?.logo_url} size={52} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
            {inst?.name}
            <Badge tone="success">Verified institution</Badge>
          </p>
          <p className="text-sm text-muted">
            {[r.requester?.name, r.requester?.designation].filter(Boolean).join(", ")}
            {inst?.city ? ` · ${inst.city}` : ""}
          </p>
        </div>
        {inst?.slug && (
          <Link href={`/i/${inst.slug}`} target="_blank" className="hidden h-9 shrink-0 items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas sm:inline-flex">
            About
          </Link>
        )}
      </section>

      <RequestFacts r={r} />

      {contactOpen && r.requester && (
        <ContactCard
          title="Contact the institution"
          name={r.requester.name ?? inst?.name ?? "Institution"}
          sub={[r.requester.designation, inst?.name].filter(Boolean).join(", ")}
          email={r.requester.email}
          phone={r.requester.phone}
        />
      )}

      {r.status === "sent" && <ReplyPanel requestId={r.id} institution={inst?.name ?? "the institution"} />}
      {r.status === "withdrawn" && (
        <p className="rounded-2xl border border-line bg-white p-5 text-[15px] text-muted">The institution withdrew this request. No reply is needed.</p>
      )}
    </div>
  );
}
