import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveInstitution } from "@/lib/institution";
import { createClient } from "@/lib/supabase/server";
import { closeRequest } from "@/app/institution/actions";
import { ContactCard, RequestFacts, type RequestDetail } from "@/components/requests/request-views";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { displayName } from "@/lib/names";

export const metadata: Metadata = { title: "Request" };

export default async function InstitutionRequest({ params }: { params: Promise<{ id: string }> }) {
  await requireActiveInstitution();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_request", { p_id: id });
  const r = data as RequestDetail | null;
  if (!r || r.viewer !== "institution") notFound();
  const ex = r.expert;
  const name = displayName(ex?.name) ?? "Expert";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <Link href="/institution/requests" className="w-fit text-sm font-semibold text-brand hover:underline">
        ← All requests
      </Link>

      {ex && (
        <Link href={`/institution/experts/${ex.slug}`} className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 hover:bg-canvas/60 sm:p-5">
          <Avatar name={ex.name} email={ex.slug} src={ex.avatar_url} size={52} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
              {name}
              {ex.is_verified && <VerifiedTick size={16} />}
            </span>
            {ex.headline && <span className="block truncate text-sm text-muted">{ex.headline}</span>}
          </span>
          <span className="hidden text-sm font-semibold text-brand sm:block">View profile</span>
        </Link>
      )}

      <RequestFacts r={r} />

      {(r.status === "accepted" || r.status === "completed") && ex && (
        <ContactCard title={`Contact ${name.split(" ")[0]}`} name={name} sub={ex.headline} email={ex.email} phone={ex.phone} />
      )}

      {r.status === "sent" && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] text-ink-2">Waiting for {name.split(" ")[0]} to reply. We&apos;ll email you when they do.</p>
          <ConfirmButton
            action={closeRequest}
            fields={{ id: r.id, status: "withdrawn" }}
            label="Withdraw request"
            confirm="Withdraw this request?"
            body={`${name.split(" ")[0]} won't be able to accept it any more.`}
            danger
          />
        </section>
      )}
      {r.status === "accepted" && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] text-ink-2">After the session, mark it as done to keep your records tidy.</p>
          <ConfirmButton action={closeRequest} fields={{ id: r.id, status: "completed" }} label="Mark as done" confirm="Mark this session as done?" body="It moves to Past." />
        </section>
      )}
    </div>
  );
}
