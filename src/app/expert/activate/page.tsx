import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireExpert } from "@/lib/expert";
import { PayButton } from "@/components/expert/pay-button";

export const metadata: Metadata = { title: "Activate your membership" };

const BENEFITS = [
  "A professional profile institutions can discover",
  "AI fills your profile from your resume in seconds",
  "Your own shareable profile link for LinkedIn",
  "Eligible for the InEdX verified blue tick",
  "Phone and email stay private until you accept an introduction",
  "No renewals and no commission on your fees",
];

export default async function ActivatePage() {
  const { expert } = await requireExpert(true);
  if (expert.membership_status === "active") redirect("/expert");

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-[28px] font-bold tracking-tight">Activate your expert membership</h1>
        <p className="text-[15px] text-muted">One payment. Lifetime access. Then build your profile.</p>
      </div>

      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="flex items-end justify-between gap-4 bg-navy px-6 py-5 text-white">
          <div>
            <p className="text-sm text-white/70">InEdX expert membership</p>
            <p className="mt-1 text-[34px] font-bold leading-none">
              ₹299 <span className="text-base font-medium text-white/70">one time</span>
            </p>
          </div>
          <span className="rounded-full bg-teal px-3 py-1 text-xs font-semibold">No renewals</span>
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
          <PayButton />
        </div>
      </section>

      <p className="text-center text-xs leading-relaxed text-subtle">
        By paying you agree to the InEdX{" "}
        <a href="/terms" className="underline">Terms</a> and{" "}
        <a href="/refunds" className="underline">Refund Policy</a>. A receipt is available in your
        account right after payment.
      </p>
    </div>
  );
}
