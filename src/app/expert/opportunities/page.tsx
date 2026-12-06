import type { Metadata } from "next";
import Link from "next/link";
import { requireExpert } from "@/lib/expert";
import { BriefcaseIcon } from "@/components/app/icons";

export const metadata: Metadata = { title: "Opportunities" };

export default async function OpportunitiesPage() {
  const { expert } = await requireExpert();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Opportunities</h1>
        <p className="mt-1 text-[15px] text-muted">Requests from institutions for lectures, workshops, FDPs and mentoring.</p>
      </div>

      <section className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
          <BriefcaseIcon className="size-8" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink">Not open yet</h2>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
          We&apos;re verifying institutions on InEdX first. Requests from institutions aren&apos;t open yet. When they
          open, they&apos;ll appear here. Meanwhile, a complete profile with clear teaching topics is the best way to get ready.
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

    </div>
  );
}
