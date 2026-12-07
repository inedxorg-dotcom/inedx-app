"use client";

import Link from "next/link";
import { Sheet, SheetBody } from "@/components/ui/dialog";
import { SITE } from "@/lib/site";

type QA = [question: string, answer: React.ReactNode];

// Only what the product does today. Nothing here promises features that aren't built yet.
const EXPERT_FAQ: QA[] = [
  ["How do I edit my profile?", "Open Profile and tap the pencil on any section. Your changes are saved when you tap Save."],
  [
    "Who can see my profile?",
    "If your profile link is public, anyone with the link can see it. Your phone number, email and fees are never shown on it. You can hide it any time from Profile → Public profile link.",
  ],
  [
    "Can AI fill my profile from my resume?",
    <>
      Yes. Upload a PDF or Word resume (or your LinkedIn &ldquo;Save to PDF&rdquo;) from{" "}
      <Link href="/expert/setup" className="font-medium text-brand underline">Fill from resume</Link>. You review everything before it&apos;s
      added, and you can edit it afterwards.
    </>,
  ],
  [
    "How do I get the blue tick?",
    "Our team reviews expert profiles and adds the blue tick to experts we've verified. A complete profile with your real work history helps us review it.",
  ],
  [
    "How do institutions contact me?",
    "Verified institutions can find you on InEdX and send a request for a lecture, workshop, FDP or other session. We email you, and it shows under Requests. Your phone and email are shared only if you accept.",
  ],
  [
    "What if I can't take a request?",
    "Tap Decline and choose a reason, like the dates or the topic. You can add a short note. The institution sees your reason so they can plan.",
  ],
  [
    "Who pays me, and how much?",
    "You agree the fee directly with the institution, and they pay you directly. InEdX doesn't handle these payments.",
  ],
  [
    "Where is my payment receipt?",
    <>
      Open your photo at the top right, then <Link href="/expert/receipt" className="font-medium text-brand underline">Payment receipt</Link>. You
      can print it or save it as a PDF.
    </>,
  ],
  [
    "Can I get a refund?",
    <>
      See our <Link href="/refunds" className="font-medium text-brand underline">cancellation and refund policy</Link>, or write to us and
      we&apos;ll help.
    </>,
  ],
];

const INSTITUTION_FAQ: QA[] = [
  [
    "How does verification work?",
    "If your official email matches your institution's email domain on InEdX, you're verified straight away. Otherwise our team checks it by hand and emails you when it's done.",
  ],
  [
    "Why do you need my official email?",
    "It's how we confirm you really work at the institution. Personal addresses like Gmail can't be used for institution accounts.",
  ],
  [
    "How do requests work?",
    "Find an expert, tap Send request and describe what you need. The expert accepts, or declines with a reason. Once they accept, you can see their phone and email to agree the details.",
  ],
  [
    "Who pays the expert?",
    "Your institution agrees the fee with the expert and pays them directly. InEdX doesn't handle these payments.",
  ],
  [
    "Can my colleagues use InEdX too?",
    "Yes. They sign up with their official email and join your institution. Your institution's administrator approves them under Team.",
  ],
  ["Do institutions pay to use InEdX?", "Verified institutions currently pay no fee. If that changes, we'll tell you well in advance."],
];

export function HelpSheet({
  open,
  onClose,
  variant,
  onStartTour,
}: {
  open: boolean;
  onClose: () => void;
  variant: "expert" | "institution";
  onStartTour: () => void;
}) {
  const faq = variant === "expert" ? EXPERT_FAQ : INSTITUTION_FAQ;
  return (
    <Sheet open={open} onClose={onClose} title="Help">
      <SheetBody className="gap-6">
        <button
          type="button"
          onClick={() => {
            onClose();
            onStartTour();
          }}
          className="flex items-center gap-4 rounded-2xl border border-brand/20 bg-brand-soft p-4 text-left active:scale-[0.99]"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m10 8.5 5 3.5-5 3.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-ink">Take the quick tour</span>
            <span className="block text-sm text-ink-2">See where everything is in under a minute.</span>
          </span>
        </button>

        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">Common questions</h3>
          <div className="overflow-hidden rounded-2xl border border-line">
            {faq.map(([q, a]) => (
              <details key={q} className="group border-b border-line last:border-0">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-[15px] font-medium text-ink hover:bg-canvas [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{q}</span>
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-subtle transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <div className="px-4 pb-4 text-[15px] leading-relaxed text-ink-2">{a}</div>
              </details>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">Still need help?</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <a
              href={`mailto:${SITE.supportEmail}`}
              className="flex flex-col rounded-2xl border border-line p-4 hover:bg-canvas"
            >
              <span className="text-[15px] font-semibold text-ink">Email us</span>
              <span className="truncate text-sm text-brand">{SITE.supportEmail}</span>
            </a>
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="flex flex-col rounded-2xl border border-line p-4 hover:bg-canvas">
              <span className="text-[15px] font-semibold text-ink">Call us</span>
              <span className="text-sm text-brand">{SITE.phone}</span>
            </a>
          </div>
          <p className="mt-2 text-sm text-muted">{SITE.supportHours}</p>
        </section>
      </SheetBody>
    </Sheet>
  );
}
