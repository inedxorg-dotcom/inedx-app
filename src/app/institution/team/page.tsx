import type { Metadata } from "next";
import { getInstitution } from "@/lib/institution";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { manageMember } from "@/app/institution/actions";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { CopyText } from "@/components/institution/copy-text";

export const metadata: Metadata = { title: "Team" };

type Member = {
  profile_id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  designation: string | null;
  member_role: "owner" | "member";
  approved: boolean;
};

export default async function TeamPage() {
  const ctx = await getInstitution();
  if (!ctx) redirect("/institution");
  const supabase = await createClient();
  const { data } = await supabase.rpc("institution_team");
  const team = (data ?? []) as Member[];
  const isOwner = ctx.membership.member_role === "owner" && ctx.membership.approved;
  const waiting = team.filter((m) => !m.approved);
  const members = team.filter((m) => m.approved);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://inedx.org";
  const invite = `Join ${ctx.institution.name} on InEdX to find verified industry experts for guest lectures, workshops and FDPs. Sign up with your @${ctx.institution.email_domain} email: ${site}/signup?as=institution`;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Team</h1>
        <p className="mt-1 text-[15px] text-muted">Everyone from {ctx.institution.name} on InEdX.</p>
      </div>

      {isOwner && waiting.length > 0 && (
        <section className="rounded-2xl border border-warn/30 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Waiting for your approval</h2>
          <p className="mt-1 text-sm text-muted">Approve only people who work at {ctx.institution.name}. Students shouldn&apos;t have access.</p>
          <ul className="mt-4 flex flex-col divide-y divide-line">
            {waiting.map((m) => (
              <li key={m.profile_id} className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <Person m={m} />
                <div className="flex gap-2">
                  <ConfirmButton action={manageMember} fields={{ profileId: m.profile_id, approve: "false" }} label="Remove" confirm={`Remove ${m.full_name || m.email}?`} body="They won't be able to use InEdX for your institution." danger />
                  <ConfirmButton action={manageMember} fields={{ profileId: m.profile_id, approve: "true" }} label="Approve" confirm={`Approve ${m.full_name || m.email}?`} body="They'll be able to search experts and send requests for your institution." />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Members</h2>
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {members.map((m) => (
            <li key={m.profile_id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
              <Person m={m} />
              {m.member_role === "owner" ? (
                <Badge tone="brand">Administrator</Badge>
              ) : (
                isOwner &&
                m.profile_id !== ctx.profile.id && (
                  <ConfirmButton action={manageMember} fields={{ profileId: m.profile_id, approve: "false" }} label="Remove" confirm={`Remove ${m.full_name || m.email}?`} body="They won't be able to use InEdX for your institution." danger className="h-9 px-4 text-sm" />
                )
              )}
            </li>
          ))}
        </ul>
        {!ctx.membership.approved && (
          <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm text-ink-2">
            Your access is waiting for approval from your institution&apos;s administrator.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Invite colleagues</h2>
        <p className="text-[15px] text-ink-2">
          Colleagues join by signing up with their official <span className="font-semibold">@{ctx.institution.email_domain}</span> email.
          {isOwner ? " You'll approve them here." : " Your administrator approves them."}
        </p>
        <CopyText text={invite} label="Copy invite message" />
      </section>
    </div>
  );
}

function Person({ m }: { m: Member }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <Avatar name={m.full_name} email={m.email} src={m.avatar_url} size={44} />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold text-ink">{m.full_name || m.email}</span>
        <span className="block truncate text-sm text-muted">{[m.designation, m.email].filter(Boolean).join(" · ")}</span>
      </span>
    </span>
  );
}
