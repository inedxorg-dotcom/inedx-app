import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { InstitutionMark } from "@/components/institution/institution-search";
import { MapPinIcon } from "@/components/app/icons";

type PublicInstitution = {
  slug: string;
  name: string;
  short_name: string | null;
  kind: "university" | "college" | "institute";
  category: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  country: string;
  website: string | null;
  about: string | null;
  logo_url: string | null;
  naac_grade: string | null;
  is_partner: boolean;
  on_inedx: boolean;
};

const load = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{2,90}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_institution", { p_slug: slug });
  return (data as PublicInstitution | null) ?? null;
});

const KIND = { university: "University", college: "College", institute: "Institute" };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const i = await load(slug.toLowerCase());
  if (!i) return { title: "Institution not found" };
  const place = [i.city, i.state].filter(Boolean).join(", ");
  return {
    title: `${i.name}${place ? `, ${place}` : ""}`,
    description: i.about?.slice(0, 160) || `${i.name} on InEdX: industry experts for guest lectures, workshops and faculty development.`,
    // Only institutions that are on InEdX (or Founding Partners) are worth indexing.
    robots: { index: i.on_inedx || i.is_partner, follow: true },
  };
}

export default async function InstitutionPublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = await load(slug.toLowerCase());
  if (!i) notFound();
  const place = [i.city, i.state, i.country !== "India" ? i.country : null].filter(Boolean).join(", ");
  const website = i.website ? (i.website.startsWith("http") ? i.website : `https://${i.website}`) : null;

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="InEdX">
            <Logo height={24} />
          </Link>
          <Link href="/signup?as=expert" className="inline-flex h-10 items-center rounded-full border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
            Join as an expert
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:p-7">
          <InstitutionMark name={i.name} src={i.logo_url} size={88} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{i.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted">
              <span>{i.category || KIND[i.kind]}</span>
              {place && (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="size-4" />
                  {place}
                </span>
              )}
              {i.naac_grade && <span>NAAC {i.naac_grade}</span>}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {i.on_inedx && <Badge tone="success">✓ Verified on InEdX</Badge>}
              {i.is_partner && <Badge tone="brand">InEdX Founding Partner</Badge>}
            </div>
          </div>
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-10 w-fit items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-canvas">
              Website ↗
            </a>
          )}
        </section>

        {i.about && (
          <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
            <h2 className="mb-3 text-lg font-semibold text-ink">About</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{i.about}</p>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink">Are you an industry expert?</h2>
            <p className="text-[15px] text-muted">
              Build a verified profile so institutions like {i.short_name || i.name} can invite you for guest lectures, workshops and FDPs.
            </p>
            <Link href="/signup?as=expert" className="mt-2 inline-flex h-11 w-fit items-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">
              Join as an expert
            </Link>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink">Work at {i.short_name || i.name}?</h2>
            <p className="text-[15px] text-muted">
              {i.on_inedx
                ? "Your institution is on InEdX. Sign up with your official email to join your team."
                : "Find verified industry experts for your students and faculty. Free for institutions."}
            </p>
            <Link href="/signup?as=institution" className="mt-2 inline-flex h-11 w-fit items-center rounded-full border border-brand px-5 text-[15px] font-semibold text-brand hover:bg-brand-soft">
              {i.on_inedx ? "Join your team" : "Register your institution"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="pb-10 text-center text-sm text-muted">
        <Link href="/" className="hover:text-ink">
          InEdX
        </Link>{" "}
        · Where industry leaders shape tomorrow&apos;s workforce
      </footer>
    </div>
  );
}
