import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { SITE } from "@/lib/site";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { CookieNotice } from "@/components/marketing/cookie-notice";
import { loadPublicExpert } from "@/components/expert/public-profile";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { displayName } from "@/lib/names";
import { AdFilm } from "@/components/marketing/ad-film";

export const metadata: Metadata = {
  title: { absolute: "InEdX · Verified industry experts for universities, colleges and educational institutions" },
  description: SITE.description,
  alternates: { canonical: "/" },
};

const ENGAGEMENTS = [
  { title: "Guest lectures", body: "Real-world perspective in a single session." },
  { title: "Workshops", body: "Hands-on skills students can use straight away." },
  { title: "Faculty development", body: "FDPs that keep teaching current with industry." },
  { title: "Curriculum review", body: "Courses aligned with what employers need." },
  { title: "Mentoring & projects", body: "Guidance for capstones, research and careers." },
  { title: "Placement training", body: "Interview, communication and job-readiness prep." },
];

const FAQ = [
  {
    q: "Who can join as an expert?",
    a: "Working or retired professionals from any industry who want to teach, mentor or advise students and faculty. You build a profile, and we review experts before giving the verified blue tick.",
  },
  {
    q: "What does the ₹299 cover?",
    a: "Your expert membership: your professional profile, AI-assisted setup from your resume, a shareable public profile link, and invitations from verified institutions. We take no commission on your fees.",
  },
  {
    q: "Do institutions pay to use InEdX?",
    a: "Verified institutions currently pay no fee. Universities, colleges and educational institutions register with their official email address, and every institution is verified, through its official email domain or by our team, before it can contact experts. If this changes, we'll tell institutions well in advance.",
  },
  {
    q: "Who sets the fee for a session?",
    a: "You and the institution agree on fees directly. InEdX never takes a cut of what you earn.",
  },
  {
    q: "Will my phone number and email be public?",
    a: "Never. Your public profile shows your experience and expertise only. Contact details are shared only when you accept an introduction.",
  },
  {
    q: "Can I get a refund?",
    a: "The membership fee is non-refundable once your membership is active. If you were charged twice, or money was deducted but your membership wasn't activated, we refund it in full. See our Cancellation & Refund Policy.",
  },
];

export default async function Landing() {
  const { user } = await getSession();

  return (
    <div className="bg-white">
      <SiteHeader signedIn={!!user} />

      <main>
        {/* ---------------------------------------------------------- Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_0%,#eef1fc_0%,transparent_70%),radial-gradient(40%_40%_at_0%_30%,#e7f6f3_0%,transparent_70%)]" />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 pt-10 pb-12 sm:px-6 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-20 lg:pb-16">
            <div className="flex min-w-0 flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                <span className="size-1.5 animate-pulse rounded-full bg-teal" aria-hidden="true" />
                Now onboarding founding experts
              </span>
              <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[56px]">
                Industry experts, <span className="text-brand">in every classroom.</span>
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-muted">
                India&apos;s network connecting verified industry professionals with universities, colleges and institutions, for guest
                lectures, workshops, FDPs and mentoring.
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  href={user ? "/home" : "/signup?as=expert"}
                  className="h-12 rounded-full bg-brand px-7 text-center text-base font-semibold leading-[48px] text-white shadow-[0_8px_20px_-6px_rgb(32_63_190/0.55)] hover:bg-brand-hover"
                >
                  {user ? "Go to your account" : "Join as an expert"}
                </Link>
                {!user && (
                  <Link
                    href="/signup?as=institution"
                    className="h-12 rounded-full border border-line-strong bg-white px-7 text-center text-base font-semibold leading-[46px] text-ink hover:bg-canvas"
                  >
                    Register your institution
                  </Link>
                )}
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
                {["Verified both ways", "Contact details stay private", "0% commission"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <AdFilm className="mx-auto w-full max-w-[520px]" />
          </div>

          {/* Two paths: highlighted, side by side */}
          <div className="relative mx-auto grid max-w-6xl gap-4 px-5 pb-16 sm:px-6 md:grid-cols-2 lg:pb-24">
            <PathCard
              id="experts"
              tone="navy"
              eyebrow="For industry experts"
              title="Teach what you know. Get invited."
              points={[
                ["Profile ready in minutes", "AI reads your resume and fills it in. You check everything."],
                ["Found by colleges", "Institutions search by topic, city and format, and send you requests."],
                ["Verified blue tick", "Stand out as a trusted, reviewed professional."],
                ["Keep 100% of your fee", "You agree fees directly. InEdX takes no commission."],
              ]}
              cta={user ? { href: "/home", label: "Go to your account" } : { href: "/signup?as=expert", label: "Join as an expert" }}
              note={`₹${SITE.membershipFeeInr} expert membership`}
            />
            <PathCard
              id="institutions"
              tone="light"
              eyebrow="For universities, colleges & institutions"
              title="Bring industry into your campus."
              points={[
                ["Verified institutions only", "Every institution is checked through its official email or by our team."],
                ["Reviewed expert profiles", "Real industry experience, with a blue tick for verified experts."],
                ["Search in seconds", "By topic, industry, city, language, online or in person."],
                ["Requests in a few clicks", "Contact details are shared once the expert accepts."],
              ]}
              cta={user ? { href: "/home", label: "Go to your account" } : { href: "/signup?as=institution", label: "Register your institution" }}
              note="Use your official institution email"
            />
          </div>
        </section>

        <FeaturedExperts />

        {/* ---------------------------------------------------------- Engagements */}
        <section className="border-y border-line bg-canvas">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
            <SectionHead
              eyebrow="What experts do on InEdX"
              title="Every way industry can strengthen education"
              body="One platform for every kind of academic engagement, on campus or online."
            />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ENGAGEMENTS.map((e, i) => (
                <div key={e.title} className="surface flex flex-col gap-1 p-6">
                  <span aria-hidden="true" className={i % 2 ? "mb-3 h-1 w-8 rounded-full bg-teal" : "mb-3 h-1 w-8 rounded-full bg-brand"} />
                  <div>
                    <h3 className="text-lg font-bold tracking-tight text-ink">{e.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{e.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- How it works */}
        <section id="how-it-works" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="How it works" title="From profile to classroom in three steps" />
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                ["Create your profile", "Join, activate your membership and let AI build your profile from your resume."],
                ["Get discovered", "Verified institutions find you by expertise and send requests for sessions."],
                ["Accept and teach", "Accept the requests you like. Contact details are shared, and you agree the details directly."],
              ].map(([t, b], i) => (
                <li key={t} className="surface relative flex flex-col gap-3 p-6">
                  <span className="flex size-10 items-center justify-center rounded-full bg-navy text-base font-bold text-white">{i + 1}</span>
                  <h3 className="text-lg font-semibold text-ink">{t}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------- Pricing */}
        <section id="pricing" className="scroll-mt-16 border-y border-line bg-canvas">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="Pricing" title="Simple and transparent" body="No commission. No surprises." />
            <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
              <PriceCard
                label="Experts"
                price={`₹${SITE.membershipFeeInr}`}
                note="expert membership"
                features={[
                  "Professional expert profile",
                  "AI profile setup from your resume",
                  "Shareable public profile link",
                  "Requests from verified institutions",
                  "Eligible for the verified blue tick",
                  "0% commission on your fees",
                ]}
                cta={{ href: "/signup?as=expert", label: "Join as an expert" }}
                featured
                hideCta={!!user}
              />
              <PriceCard
                label="Institutions"
                price="Verified"
                note="institutions only · no fee at present"
                features={[
                  "Institution account and verification",
                  "Search and discover experts",
                  "Send session requests",
                  "Colleagues join with the same email domain",
                  "No placement or booking fees",
                ]}
                cta={{ href: "/signup?as=institution", label: "Register your institution" }}
                hideCta={!!user}
              />
            </div>
            <p className="mt-6 text-center text-sm text-muted">
              Prices in Indian Rupees.{" "}
              <Link href="/refunds" className="font-medium text-brand hover:underline">
                Cancellation & refund policy
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- FAQ */}
        <section id="faq" className="scroll-mt-16">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="FAQ" title="Questions, answered" />
            <div className="surface mt-10 divide-y divide-line">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-base font-semibold text-ink">
                    {f.q}
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-canvas text-lg text-ink-2 transition-transform group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="-mt-1 pb-5 text-[15px] leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-center text-[15px] text-muted">
              Still have questions?{" "}
              <a href={`mailto:${SITE.supportEmail}`} className="font-semibold text-brand hover:underline">
                {SITE.supportEmail}
              </a>
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- CTA */}
        {!user && (
          <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 sm:pb-24">
            <div className="relative overflow-hidden rounded-3xl bg-brand px-6 py-12 text-center text-white sm:px-12 sm:py-16">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_100%_0%,rgb(19_163_138/0.45)_0%,transparent_70%)]" />
              <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
                <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">Your experience belongs in a classroom.</h2>
                <p className="text-lg text-white/80">Join India&apos;s growing network of industry experts teaching the next generation.</p>
                <Link
                  href="/signup?as=expert"
                  className="h-12 w-full rounded-full bg-white px-7 text-base font-semibold leading-[48px] text-brand hover:bg-brand-soft sm:w-auto"
                >
                  Join as an expert
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
      <CookieNotice />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

/** Real founding experts who agreed to be featured (SITE.featuredExperts). Hidden when there are none. */
async function FeaturedExperts() {
  const slugs = SITE.featuredExperts.slice(0, 6);
  if (slugs.length === 0) return null;
  const experts = (await Promise.all(slugs.map((s) => loadPublicExpert(s)))).filter((e) => e !== null);
  if (experts.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 sm:pb-20">
      <SectionHead eyebrow="Founding experts" title="Meet some of our experts" />
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {experts.map((e) => (
          <li key={e.slug}>
            <Link href={`/e/${e.slug}`} className="surface flex h-full flex-col items-center p-6 text-center transition hover:shadow-[0_6px_20px_rgb(16_24_40/0.08)]">
              <Avatar name={e.full_name} email={e.slug} src={e.avatar_url} size={96} />
              <span className="mt-4 flex items-center gap-1.5 text-lg font-bold tracking-tight text-ink">
                {displayName(e.full_name)}
                {e.is_verified && <VerifiedTick size={18} />}
              </span>
              {e.headline && <span className="mt-1 line-clamp-2 text-[15px] leading-snug text-muted">{e.headline}</span>}
              {e.teaching_topics.length > 0 && (
                <span className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {e.teaching_topics.slice(0, 2).map((t) => (
                    <span key={t} className="rounded-full bg-teal-soft px-2.5 py-1 text-[13px] font-medium text-teal-text">
                      {t}
                    </span>
                  ))}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionHead({
  eyebrow,
  title,
  body,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  body?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto flex max-w-2xl flex-col items-center gap-3 text-center" : "flex flex-col gap-3"}>
      <p className="text-sm font-semibold tracking-wide text-brand uppercase">{eyebrow}</p>
      <h2 className="text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {body && <p className="text-lg leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

function Check({ large = false }: { large?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal ${large ? "size-6" : "size-5"}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" className={large ? "size-4" : "size-3.5"}>
        <path fill="currentColor" d="M8.2 13.6 4.6 10l-1.2 1.2 4.8 4.8 9-9-1.2-1.2z" />
      </svg>
    </span>
  );
}

function PriceCard({
  label,
  price,
  note,
  features,
  cta,
  featured = false,
  hideCta = false,
}: {
  label: string;
  price: string;
  note: string;
  features: string[];
  cta: { href: string; label: string };
  featured?: boolean;
  hideCta?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-6 rounded-2xl border bg-white p-7 ${featured ? "border-brand shadow-[0_8px_30px_rgb(32_63_190/0.12)]" : "border-line shadow-card"}`}>
      <div>
        <p className="text-sm font-semibold text-brand">{label}</p>
        <p className="mt-2 text-[44px] leading-none font-bold tracking-tight text-ink">{price}</p>
        <p className="mt-2 text-[15px] text-muted">{note}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-3 text-[15px] text-ink-2">
            <Check /> {f}
          </li>
        ))}
      </ul>
      {!hideCta && (
        <Link
          href={cta.href}
          className={`mt-auto h-12 rounded-full text-center text-base font-semibold leading-[48px] ${
            featured ? "bg-brand text-white hover:bg-brand-hover" : "border border-line-strong text-ink hover:bg-canvas"
          }`}
        >
          {cta.label}
        </Link>
      )}
    </div>
  );
}

/** Illustration of a request card and an expert card (no real people). */

/** A highlighted "who is this for" card with its four reasons and one button. */
function PathCard({
  id,
  tone,
  eyebrow,
  title,
  points,
  cta,
  note,
}: {
  id: string;
  tone: "navy" | "light";
  eyebrow: string;
  title: string;
  points: [string, string][];
  cta: { href: string; label: string } | null;
  note: string;
}) {
  const dark = tone === "navy";
  return (
    <div
      id={id}
      className={
        dark
          ? "relative flex scroll-mt-20 flex-col overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-[0_24px_60px_-24px_rgb(11_31_102/0.6)] sm:p-8"
          : "relative flex scroll-mt-20 flex-col overflow-hidden rounded-3xl bg-white p-6 text-ink shadow-[0_24px_60px_-28px_rgb(16_24_40/0.35)] ring-1 ring-line sm:p-8"
      }
    >
      {dark && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_100%_0%,rgb(32_63_190/0.8),transparent_60%)]" />}
      {!dark && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-teal to-brand" />}
      <div className="relative flex flex-1 flex-col">
        <p className={dark ? "text-sm font-semibold tracking-wide text-[#5eead4] uppercase" : "text-sm font-semibold tracking-wide text-teal-text uppercase"}>{eyebrow}</p>
        <h2 className="mt-2 text-[26px] leading-tight font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        <ul className="mt-6 flex flex-col gap-4">
          {points.map(([t, b]) => (
            <li key={t} className="flex gap-3">
              <span className={dark ? "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#5eead4]" : "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal-text"}>
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className={dark ? "block text-[15px] leading-relaxed text-white/70" : "block text-[15px] leading-relaxed text-muted"}>{b}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col items-stretch gap-2.5 pt-7 sm:items-start">
          {cta && (
            <Link
              href={cta.href}
              className={
                dark
                  ? "h-12 rounded-full bg-white px-6 text-center text-base font-semibold leading-[48px] text-navy hover:bg-brand-soft"
                  : "h-12 rounded-full bg-brand px-6 text-center text-base font-semibold leading-[48px] text-white hover:bg-brand-hover"
              }
            >
              {cta.label} →
            </Link>
          )}
          <span className={dark ? "text-center text-sm text-white/60 sm:pl-1 sm:text-left" : "text-center text-sm text-muted sm:pl-1 sm:text-left"}>{note}</span>
        </div>
      </div>
    </div>
  );
}
