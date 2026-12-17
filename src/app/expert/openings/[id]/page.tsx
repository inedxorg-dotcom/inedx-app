import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireExpert } from "@/lib/expert";
import { createClient } from "@/lib/supabase/server";
import { OpeningContactCard } from "@/components/expert/opening-contact";
import { RefreshOnMount } from "@/components/app/refresh-on-mount";
import { postedOn, type OpeningContact, type OpeningRow } from "@/lib/opening-format";

export const metadata: Metadata = { title: "Opening" };

export default async function ExpertOpening({ params }: { params: Promise<{ id: string }> }) {
  const { profile, expert } = await requireExpert(true);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const paid = expert.membership_status === "active";
  const [{ data }, { data: contact }, { data: seen }] = await Promise.all([
    supabase.from("openings").select("id, title, body, status, created_at").eq("id", id).maybeSingle(),
    // Only paid experts can read the contact (the database enforces this too).
    paid ? supabase.from("opening_contacts").select("email, phone").eq("opening_id", id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("opening_reads").select("opening_id").eq("opening_id", id).eq("profile_id", profile.id).maybeSingle(),
  ]);
  const o = data as OpeningRow | null;
  if (!o) notFound();
  // First time opening it: record that, then refresh once so the red dot on the tab clears.
  const firstLook = !seen;
  if (firstLook) await supabase.rpc("mark_opening_read", { p_opening: id });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      {firstLook && paid && <RefreshOnMount />}
      {paid && (
        <Link href="/expert/openings" className="text-sm font-semibold text-brand">
          ← All openings
        </Link>
      )}

      <article className="surface p-5 sm:p-6">
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">
          Opening · {postedOn(o.created_at)}
          {o.status === "closed" && <span className="text-subtle"> · Closed</span>}
        </p>
        <h1 className="mt-1 text-[22px] leading-snug font-bold tracking-tight text-ink sm:text-2xl">{o.title}</h1>
        <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{o.body}</p>
      </article>

      <section className="surface p-5 sm:p-6">
        {o.status === "closed" ? (
          <p className="text-[15px] text-muted">This requirement is closed.</p>
        ) : paid ? (
          <OpeningContactCard contact={(contact as OpeningContact | null) ?? null} />
        ) : (
          <div className="flex flex-col gap-3">
            <h2 className="text-[17px] font-bold tracking-tight text-ink">Want the contact details?</h2>
            <p className="text-[15px] text-muted">
              Activate your InEdX expert membership (₹299, one time) to see the contact for openings and get requests from institutions.
            </p>
            <Link
              href="/expert/activate"
              className="inline-flex h-11 items-center justify-center self-start rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Activate membership
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
