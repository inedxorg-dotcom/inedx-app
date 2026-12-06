import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { SITE } from "@/lib/site";
import Link from "next/link";

export const metadata: Metadata = { title: "Dashboard" };

type Membership = {
  designation: string | null;
  member_role: "owner" | "member";
  institution: {
    id: string;
    name: string;
    city: string | null;
    email_domain: string;
    status: "pending" | "verified" | "rejected";
    review_note: string | null;
  } | null;
};

export default async function InstitutionHome() {
  const profile = await requireRole("institution");
  const supabase = await createClient();

  const { data } = await supabase
    .from("institution_members")
    .select("designation, member_role, institution:institutions(id, name, city, email_domain, status, review_note)")
    .eq("profile_id", profile.id)
    .limit(1)
    .maybeSingle();

  const membership = data as unknown as Membership | null;

  if (!membership || !membership.institution) {
    return <p className="rounded-2xl border border-line bg-white p-5 text-muted">We couldn&apos;t load your institution. Please refresh the page.</p>;
  }
  const inst = membership.institution;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted">
            {membership.designation ? `${membership.designation} · ` : ""}
            {inst.city}
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{inst.name}</h1>
        </div>
        {inst.status === "verified" && <Badge tone="success">Verified institution</Badge>}
        {inst.status === "pending" && <Badge tone="warn">Verification in progress</Badge>}
        {inst.status === "rejected" && <Badge tone="danger">Verification unsuccessful</Badge>}
      </div>

      {inst.status === "pending" && (
        <section data-tour="inst-status" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">We&apos;re reviewing your institution</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Our team checks every institution by hand. Your status will change on this page once the review is done.
          </p>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <Item label="Official domain" value={`@${inst.email_domain}`} />
            <Item label="Submitted by" value={profile.full_name || profile.email} />
            <Item label="Your access" value={membership.member_role === "owner" ? "Administrator" : "Member"} />
          </dl>
        </section>
      )}

      {inst.status === "rejected" && (
        <section data-tour="inst-status" className="rounded-2xl border border-danger/20 bg-danger-soft p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">We couldn&apos;t verify your institution</h2>
          {inst.review_note && <p className="mt-1.5 text-[15px] text-ink-2">Reason: {inst.review_note}</p>}
          <p className="mt-1.5 text-[15px] text-ink-2">
            Write to {SITE.supportEmail} and we&apos;ll help you complete verification.
          </p>
        </section>
      )}

      {inst.status === "verified" && (
        <section data-tour="inst-status" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">You&apos;re verified</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            Searching experts and sending requests aren&apos;t open yet. They&apos;ll appear on this page when they open.
          </p>
        </section>
      )}
      <InviteCard />
    </div>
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
