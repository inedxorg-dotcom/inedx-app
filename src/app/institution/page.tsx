import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";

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
    return <p className="text-muted">We couldn&apos;t load your institution. Please refresh the page.</p>;
  }
  const inst = membership.institution;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted">
            {membership.designation ? `${membership.designation} · ` : ""}
            {inst.city}
          </p>
          <h1 className="text-[26px] font-bold tracking-tight">{inst.name}</h1>
        </div>
        {inst.status === "verified" && <Badge tone="success">Verified institution</Badge>}
        {inst.status === "pending" && <Badge tone="warn">Verification in progress</Badge>}
        {inst.status === "rejected" && <Badge tone="danger">Verification unsuccessful</Badge>}
      </div>

      {inst.status === "pending" && (
        <section className="rounded-card border border-line bg-white p-6 shadow-card">
          <h2 className="text-lg font-semibold">We&apos;re reviewing your institution</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Our team checks every institution before it can post opportunities or search experts. This usually
            takes one working day. We&apos;ll email you at {profile.email} as soon as it&apos;s done.
          </p>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
            <Item label="Official domain" value={`@${inst.email_domain}`} />
            <Item label="Submitted by" value={profile.full_name || profile.email} />
            <Item label="Your access" value={membership.member_role === "owner" ? "Administrator" : "Member"} />
          </dl>
        </section>
      )}

      {inst.status === "rejected" && (
        <section className="rounded-card border border-danger/20 bg-danger-soft p-6">
          <h2 className="text-lg font-semibold text-ink">We couldn&apos;t verify your institution</h2>
          {inst.review_note && <p className="mt-1.5 text-[15px] text-ink-2">Reason: {inst.review_note}</p>}
          <p className="mt-1.5 text-[15px] text-ink-2">
            Write to support@inedx.org and we&apos;ll help you complete verification.
          </p>
        </section>
      )}

      {inst.status === "verified" && (
        <section className="rounded-card border border-line bg-white p-6 shadow-card">
          <h2 className="text-lg font-semibold">You&apos;re verified</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            Posting opportunities and searching the expert directory open in the next release.
          </p>
        </section>
      )}
    </div>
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
