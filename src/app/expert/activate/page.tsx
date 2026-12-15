import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireExpert } from "@/lib/expert";
import { syncPendingPayments } from "@/lib/payments";
import { PayButton } from "@/components/expert/pay-button";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BriefcaseIcon, ChevronRight } from "@/components/app/icons";

export const metadata: Metadata = { title: "Activate your membership" };

const BENEFITS = [
  "A professional profile institutions can discover",
  "AI fills your profile from your resume, and you review it",
  "Your own shareable profile link for LinkedIn",
  "Our team reviews profiles for the InEdX blue tick",
  "Your phone and email are never shown on your public profile",
  "No commission on your fees",
];

export default async function ActivatePage() {
  const { profile, expert } = await requireExpert(true);
  if (expert.membership_status === "active") redirect("/expert");

  // Paid on an earlier visit but the confirmation never reached us (UPI app switch, closed tab)?
  // Ask Razorpay before asking for money again.
  const check = await syncPendingPayments(profile.id);
  if (check.activated) redirect("/expert/setup?welcome=1");

  // Openings the team has shared: seeing real work is the best reason to join.
  const supabase = await createClient();
  const { data: openings } = await supabase
    .from("openings")
    .select("id, title, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(3);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-[28px] font-bold tracking-tight">Activate your expert membership</h1>
        <p className="text-[15px] text-muted">Pay once to activate, then build your profile.</p>
      </div>

      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="flex items-end justify-between gap-4 bg-navy px-6 py-5 text-white">
          <div>
            <p className="text-sm text-white/70">InEdX expert membership</p>
            <p className="mt-1 text-[34px] font-bold leading-none">
              ₹299
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-6 p-6">
          <ul className="flex flex-col gap-3">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-3 text-[15px] text-ink-2">
                <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden="true">
                  <path fill="currentColor" d="M8.2 13.6 4.6 10l-1.2 1.2 4.8 4.8 9-9-1.2-1.2z" />
                </svg>
                {b}
              </li>
            ))}
          </ul>
          {check.refunded && (
            <p className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-ink-2">
              An earlier payment of yours was not completed in time, so Razorpay is returning it to your
              account (usually within 5–7 working days). Please pay again below to activate.
            </p>
          )}
          <PayButton triedBefore={check.pending > 0} />
        </div>
      </section>

      {(openings ?? []).length > 0 && (
        <section className="surface overflow-hidden">
          <h2 className="px-5 pt-4 pb-1 text-[15px] font-semibold text-ink">Open now for members</h2>
          <ul className="pb-1.5">
            {(openings ?? []).map((o) => (
              <li key={o.id}>
                <Link href={`/expert/openings/${o.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-canvas/60">
                  <BriefcaseIcon className="size-5 shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{o.title}</span>
                  <ChevronRight className="size-4 shrink-0 text-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed text-subtle">
        By paying you agree to the InEdX{" "}
        <a href="/terms" className="underline">Terms</a> and{" "}
        <a href="/refunds" className="underline">Refund Policy</a>. A receipt is available in your
        account right after payment.
      </p>
    </div>
  );
}
