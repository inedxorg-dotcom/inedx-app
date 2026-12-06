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
    q: "Is it free for institutions?",
    a: "Yes, it's currently free. Universities, colleges and educational institutions register free with their official email address. Every institution is verified, through its official email domain or by our team, before it can contact experts.",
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
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_0%,#eef1fc_0%,transparent_70%),radial-gradient(40%_40%_at_0%_30%,#e7f6f3_0%,transparent_70%)]" />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 pt-12 pb-16 sm:px-6 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-24 lg:pb-24">
            <div className="flex min-w-0 flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
                Now onboarding founding experts
              </span>
              <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[56px]">
                Industry experts, <span className="text-brand">in every classroom.</span>
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-muted">
                Verified professionals for guest lectures, workshops, FDPs and mentoring at universities, colleges and
                educational institutions across India.
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  href={user ? "/home" : "/signup?as=expert"}
                  className="h-12 rounded-full bg-brand px-6 text-center text-base font-semibold leading-[48px] text-white shadow-sm hover:bg-brand-hover"
                >
                  {user ? "Go to your account" : "Join as an expert"}
                </Link>
                {!user && (
                  <Link
                    href="/signup?as=institution"
                    className="h-12 rounded-full border border-line-strong bg-white px-6 text-center text-base font-semibold leading-[46px] text-ink hover:bg-canvas"
                  >
                    I represent an institution
                  </Link>
                )}
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
                {["Verified experts and institutions", "Contact details stay private", "No commission on fees"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <HeroVisual />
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

        {/* ---------------------------------------------------------- Experts */}
        <section id="experts" className="scroll-mt-16">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
            <div className="flex min-w-0 flex-col gap-6">
              <SectionHead
                align="left"
                eyebrow="For industry experts"
                title="Share what you know. Get invited by institutions."
                body="Build a profile that shows what you can teach, not just where you've worked. Institutions find you by topic, city and format."
              />
              <ul className="flex flex-col gap-4">
                {[
                  ["Set up in minutes", "Upload your resume or LinkedIn PDF and AI fills in your profile. You review everything."],
                  ["Your own profile link", "A polished public page to share on LinkedIn and in your email signature."],
                  ["Privacy by default", "Your phone and email are never shown on your public profile."],
                  ["Keep 100% of your fee", "You agree fees directly with the institution. InEdX takes no commission."],
                ].map(([t, b]) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-0.5">
                      <Check large />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">{t}</p>
                      <p className="text-[15px] leading-relaxed text-muted">{b}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {!user && (
                <Link href="/signup?as=expert" className="w-fit text-base font-semibold text-brand hover:underline">
                  Create your expert profile →
                </Link>
              )}
            </div>
            <ExpertVisual />
          </div>
        </section>

        {/* ---------------------------------------------------------- Institutions */}
        <section id="institutions" className="scroll-mt-16 bg-navy text-white">
          <div className="relative mx-auto max-w-6xl overflow-hidden px-5 py-16 sm:px-6 sm:py-24">
            <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute -top-20 -right-24 size-[420px] opacity-[0.06]">
              <path d="M20 10h40l40 56 40-56h40L120 100l60 90h-40l-40-56-40 56H20l60-90z" fill="#fff" />
            </svg>
            <div className="relative grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
              <div className="flex flex-col gap-5">
                <p className="text-sm font-semibold tracking-wide text-teal uppercase">For educational institutions</p>
                <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
                  Bring industry into your campus, without the cold calls.
                </h2>
                <p className="text-lg leading-relaxed text-white/75">
                  Register free with your official institution email. Once verified, find experts by topic, city and
                  format, and send requests in a few clicks.
                </p>
                {!user && (
                  <Link
                    href="/signup?as=institution"
                    className="mt-2 h-12 w-full rounded-full bg-white px-6 text-center text-base font-semibold leading-[48px] text-navy hover:bg-brand-soft sm:w-fit"
                  >
                    Register your institution, free
                  </Link>
                )}
              </div>
              <ul className="grid gap-4 sm:grid-cols-2">
                {[
                  ["Verified both ways", "Every institution is verified through its official email or by our team, and experts earn a blue tick."],
                  ["Search by what you need", "Topic, industry, city, language, and online or in-person delivery."],
                  ["Meet NAAC & NBA goals", "Document industry interaction, FDPs and curriculum feedback."],
                  ["Free for institutions", "InEdX is currently free for institutions. No hidden charges."],
                ].map(([t, b]) => (
                  <li key={t} className="rounded-card border border-white/10 bg-white/5 p-5">
                    <p className="font-semibold">{t}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-white/70">{b}</p>
                  </li>
                ))}
              </ul>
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
                price="Free"
                note="for verified educational institutions"
                features={[
                  "Institution account and verification",
                  "Search and discover experts",
                  "Send session requests",
                  "Unlimited team members on your domain",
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
          <section className="px-5 pb-16 sm:px-6 sm:pb-24">
            <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-brand px-6 py-12 text-center text-white sm:px-12 sm:py-16">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_100%_0%,rgb(19_163_138/0.45)_0%,transparent_70%)]" />
              <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
                <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">Your experience belongs in a classroom.</h2>
                <p className="text-lg text-white/80">Join India&apos;s growing network of industry experts teaching the next generation.</p>
                <Link
                  href="/signup?as=expert"
                  className="h-12 w-full rounded-full bg-white px-7 text-base font-semibold leading-[48px] text-brand hover:bg-brand-soft sm:w-auto"
                >
                  Join as an expert, ₹{SITE.membershipFeeInr} once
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
function HeroVisual() {
  return (
    <div className="relative mx-auto w-full min-w-0 max-w-md lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-4 rounded-[28px] bg-gradient-to-br from-brand/10 via-transparent to-teal/10 blur-2xl" />
      <div className="relative flex flex-col gap-4">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_12px_40px_rgb(16_24_40/0.10)]">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">AR</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold text-ink">
                Ananya Rao
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path fill="#203FBE" d="M12 1.5l2.6 2 3.2-.3 1 3.1 2.8 1.6-.8 3.1 1.6 2.8-2.4 2.1-.1 3.3-3.2.7-1.8 2.7-3-1.3-3 1.3-1.8-2.7-3.2-.7-.1-3.3L.8 14l1.6-2.8-.8-3.1 2.8-1.6 1-3.1 3.2.3z" />
                  <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </p>
              <p className="truncate text-sm text-muted">Cloud Architect · 14 years · Bengaluru</p>
            </div>
            <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-semibold text-teal-text">Available</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {["Cloud security", "DevOps", "System design"].map((t) => (
              <span key={t} className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">{t}</span>
            ))}
          </div>
        </div>

        <div className="ml-6 rounded-2xl border border-line bg-white p-5 shadow-[0_12px_40px_rgb(16_24_40/0.10)] sm:ml-12">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">New request</p>
          <p className="mt-1.5 font-semibold text-ink">Guest lecture: Cloud careers for final-year B.Tech</p>
          <p className="mt-1 text-sm text-muted">Verified engineering institution · Mysuru · In person</p>
          <div className="mt-4 flex gap-2">
            <span className="h-9 flex-1 rounded-lg bg-brand text-center text-sm leading-9 font-semibold text-white">Accept</span>
            <span className="h-9 flex-1 rounded-lg border border-line-strong text-center text-sm leading-9 font-semibold text-ink-2">Decline</span>
          </div>
        </div>

        <div className="mr-10 flex items-center gap-3 self-end rounded-xl border border-line bg-white px-4 py-3 shadow-[0_12px_40px_rgb(16_24_40/0.10)]">
          <span className="flex size-8 items-center justify-center rounded-full bg-teal text-white">
            <svg viewBox="0 0 20 20" className="size-4">
              <path fill="currentColor" d="M8.2 13.6 4.6 10l-1.2 1.2 4.8 4.8 9-9-1.2-1.2z" />
            </svg>
          </span>
          <p className="text-sm font-semibold text-ink">Institution verified</p>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-subtle">Illustration</p>
    </div>
  );
}

function ExpertVisual() {
  return (
    <div className="rounded-2xl border border-line bg-canvas p-4 sm:p-6" aria-hidden="true">
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
        <div className="h-16 bg-navy" />
        <div className="-mt-8 px-5 pb-5">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand text-lg font-semibold text-white ring-4 ring-white">RK</span>
          <p className="mt-3 font-semibold text-ink">Rahul Kulkarni</p>
          <p className="text-sm text-ink-2">Head of Product at a fintech · 12 years in product management</p>
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-ink">Profile strength</span>
            <span className="text-sm text-muted">
              <span className="font-semibold text-ink">90%</span> · All-star
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full w-[90%] rounded-full bg-teal" />
          </div>
          <p className="mt-5 text-xs font-semibold tracking-wide text-muted uppercase">Can teach</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["Product management", "Fintech in India", "Design thinking", "Careers in product"].map((t) => (
              <span key={t} className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal-text">{t}</span>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-canvas px-3 py-2.5 text-sm text-ink-2">inedx.org/e/rahul-kulkarni</div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-subtle">Illustration</p>
    </div>
  );
}
