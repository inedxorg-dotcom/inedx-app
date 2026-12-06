import type { Metadata } from "next";
import Link from "next/link";
import { requireActiveInstitution } from "@/lib/institution";
import { LogoForm, PageForm } from "@/components/institution/page-forms";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Institution page" };

export default async function InstitutionPageSettings() {
  const ctx = await requireActiveInstitution();
  const d = ctx.directory;
  const inst = ctx.institution;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Institution page</h1>
        <p className="mt-1 text-[15px] text-muted">What experts see about {inst.name} on requests and on your public page.</p>
      </div>

      <section className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-ink">{inst.name}</h2>
          <Badge tone="success">Verified</Badge>
          {d?.is_partner && <Badge tone="brand">Founding Partner</Badge>}
        </div>
        {d ? <LogoForm name={inst.name} logo={d.logo_url} /> : null}
      </section>

      {d ? (
        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <PageForm about={d.about} website={d.website} naac={d.naac_grade} />
        </section>
      ) : (
        <p className="rounded-2xl border border-line bg-white p-5 text-[15px] text-muted">
          Your institution isn&apos;t linked to the InEdX directory yet. Write to us and we&apos;ll link it.
        </p>
      )}

      {d?.slug && (
        <Link
          href={`/i/${d.slug}`}
          target="_blank"
          className="flex items-center justify-between rounded-2xl border border-line bg-white p-5 text-[15px] font-semibold text-brand hover:bg-canvas/60"
        >
          See your public page
          <span aria-hidden="true">↗</span>
        </Link>
      )}
    </div>
  );
}
