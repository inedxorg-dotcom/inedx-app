import type { Metadata } from "next";
import Link from "next/link";
import { requireExpert } from "@/lib/expert";
import { BriefcaseIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Opportunities" };

const STEPS = [
  ["An institution finds you", "Verified institutions search experts by topic, industry, city and how you like to engage."],
  ["You get an invitation", "You see the request here, with the topic, date, format and the institution's details, plus an email."],
  ["You decide", "Accept or decline. Your phone and email are shared with the institution only when you accept."],
];

export default async function OpportunitiesPage() {
  const { expert } = await requireExpert();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Opportunities</h1>
        <p className="mt-1 text-[15px] text-muted">Invitations from institutions for lectures, workshops, FDPs and mentoring.</p>
      </div>

      <section className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
          <BriefcaseIcon className="size-8" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink">No invitations yet</h2>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
          We&apos;re onboarding verified institutions now. A complete, public profile with clear teaching topics gets invited
          first.
        </p>
        <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            href="/expert/profile#teaching"
            className="inline-flex h-10 items-center justify-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Update teaching topics
          </Link>
          {!expert.is_public && (
            <Link
              href="/expert/profile#link"
              className="inline-flex h-10 items-center justify-center rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas"
            >
              Make profile public
            </Link>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">How invitations work</h2>
        <ol className="mt-4 flex flex-col gap-5">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-ink">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
