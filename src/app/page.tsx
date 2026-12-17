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
import { HeroStage } from "@/components/marketing/hero-stage";
import { Magnetic, SpotlightGroup, Tilt } from "@/components/marketing/motion";
import { AudienceSteps } from "@/components/marketing/audience-steps";
import { LandingStructuredData } from "@/components/marketing/structured-data";

const TITLE = "InEdX · Verified industry experts for universities, colleges and educational institutions";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: SITE.description,
  keywords: [
    "industry experts for colleges",
    "guest lecture speakers India",
    "industry expert guest lecture",
    "faculty development programme experts",
    "FDP resource person",
    "workshop trainers for colleges",
    "industry academia connect",
    "curriculum review experts",
    "placement training experts",
    "mentors for students",
  ],
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: SITE.description, url: "/", type: "website", locale: "en_IN", siteName: "InEdX" },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE.description },
  other: { "geo.region": "IN-KA", "geo.placename": "Bengaluru", "geo.position": "13.0418;77.5004", ICBM: "13.0418, 77.5004" },
};

const ENGAGEMENTS = [
  { title: "Guest lectures", body: "Real-world perspective in a single session.", icon: "M4 6h16v10H4zM8 20h8M12 16v4" },
  { title: "Workshops", body: "Hands-on skills students can use straight away.", icon: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" },
  { title: "Faculty development", body: "FDPs that keep teaching current with industry.", icon: "M3 10 12 5l9 5-9 5-9-5ZM7 12.5V16c1.5 1.4 3 2 5 2s3.5-.6 5-2v-3.5" },
  { title: "Curriculum review", body: "Courses aligned with what employers need.", icon: "M9 4h6l1 2h3v15H5V6h3zM9 12l2 2 4-4" },
  { title: "Mentoring & projects", body: "Guidance for capstones, research and careers.", icon: "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM4 21c0-4 3.6-7 8-7s8 3 8 7" },
  { title: "Placement training", body: "Interview, communication and job-readiness prep.", icon: "M4 8h16v12H4zM9 8V5h6v3M4 13h16" },
];

const FIELDS = [
  "AI & Data Science",
  "Finance & Banking",
  "Healthcare",
  "Manufacturing",
  "Cybersecurity",
  "Marketing & Brand",
  "Law & Policy",
  "Product Management",
  "Civil & Infrastructure",
  "Entrepreneurship",
  "HR & Leadership",
  "Design & UX",
];

const FAQ = [
  {
    q: "What is InEdX?",
    a: "InEdX is an India-wide network that connects universities, colleges and educational institutions with verified industry experts for guest lectures, workshops, faculty development programmes (FDPs), curriculum review, mentoring and placement training.",
  },
  {
    q: "How can an institution find an industry expert for a guest lecture?",
    a: "Register your institution on InEdX with your official email address. Once verified, search experts by topic, industry, city, language and format (online or in person), then send a session request. Contact details are shared once the expert accepts.",
  },
  {
    q: "Who can join as an expert?",
    a: "Working or retired professionals from any industry who want to teach, mentor or advise students and faculty. You build a profile, and we review experts before giving the verified blue tick.",
  },
  {
    q: `What does the ₹${SITE.membershipFeeInr} cover?`,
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
  const expertCta = user ? { href: "/home", label: "Go to your account" } : { href: "/signup?as=expert", label: "Join as an expert" };
  const institutionCta = user ? { href: "/home", label: "Go to your account" } : { href: "/signup?as=institution", label: "Register your institution" };

  return (
    <div className="overflow-x-clip bg-white">
      <LandingStructuredData faq={FAQ} />
      <SiteHeader signedIn={!!user} />

      <main>
        {/* ---------------------------------------------------------- Hero */}
        <section className="relative isolate">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -top-40 right-[-10%] size-[620px] rounded-full bg-[radial-gradient(closest-side,#e3e9ff,transparent)]" />
            <div className="absolute top-40 -left-40 size-[480px] rounded-full bg-[radial-gradient(closest-side,#dcf5ef,transparent)]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgb(16_24_40/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(16_24_40/0.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(70%_60%_at_50%_30%,#000,transparent)]" />
          </div>

          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-5 pt-10 pb-10 sm:px-6 sm:pt-14 lg:grid-cols-[1fr_1.02fr] lg:gap-10 lg:pt-16 lg:pb-14">
            <div className="hero-in flex min-w-0 flex-col items-center gap-6 text-center lg:items-start lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-brand shadow-[0_4px_14px_-6px_rgb(32_63_190/0.3)] backdrop-blur">
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="absolute inset-0 animate-ping rounded-full bg-teal/60" />
                  <span className="relative size-2 rounded-full bg-teal" />
                </span>
                Now onboarding founding experts
              </span>
              <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight text-ink min-[400px]:text-[44px] sm:text-[56px] lg:text-[48px] xl:text-[54px]">
                <span className="block">Industry experts,</span> <span className="text-gradient block">in every classroom.</span>
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted sm:text-xl">
                India&apos;s network connecting verified industry professionals with universities, colleges and educational institutions, for guest lectures,
                workshops, FDPs and mentoring.
              </p>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Magnetic className="w-full sm:w-auto">
                  <Link href={expertCta.href} className="btn-primary group w-full sm:w-auto">
                    {expertCta.label}
                    <Arrow />
                  </Link>
                </Magnetic>
                {!user && (
                  <Magnetic className="w-full sm:w-auto" strength={0.2}>
                    <Link href="/signup?as=institution" className="btn-ghost w-full sm:w-auto">
                      Register your institution
                    </Link>
                  </Magnetic>
                )}
              </div>
              <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-medium text-ink-2 lg:justify-start">
                {["Verified both ways", "Contact details stay private", "0% commission"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <HeroStage className="hero-in mx-auto max-w-[520px] [animation-delay:120ms]" />
          </div>

          {/* Fields experts come from: a slow, endless strip */}
          <div className="border-y border-line bg-white/70 py-4 backdrop-blur">
            <p className="sr-only">Experts come from fields such as {FIELDS.join(", ")}.</p>
            <div aria-hidden="true" className="marquee flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
              {[0, 1].map((k) => (
                <ul key={k} className="marquee-track flex shrink-0 items-center gap-3 pr-3">
                  {FIELDS.map((f, i) => (
                    <li key={f} className="flex items-center gap-3 text-[15px] font-semibold whitespace-nowrap text-ink-2">
                      <span className={i % 2 ? "size-1.5 rounded-full bg-teal" : "size-1.5 rounded-full bg-brand"} />
                      {f}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- What is InEdX (a direct answer, for people and AI answer engines) */}
        <section aria-labelledby="what-is" className="mx-auto max-w-6xl px-5 pt-16 sm:px-6 sm:pt-24">
          <div className="reveal grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <p className="eyebrow">What is InEdX?</p>
              <h2 id="what-is" className="mt-3 text-3xl leading-tight font-bold tracking-tight text-balance text-ink sm:text-[40px]">
                The bridge between industry and India&apos;s classrooms.
              </h2>
            </div>
            <div className="flex flex-col gap-5">
              <p className="text-lg leading-relaxed text-pretty text-ink-2">
                <strong className="font-semibold text-ink">InEdX</strong> is where universities, colleges and educational institutions find verified
                industry professionals for guest lectures, workshops, faculty development programmes, curriculum review, mentoring and placement training.
                Experts build a profile in minutes; institutions search, send a request, and agree the details directly.
              </p>
              <dl className="grid grid-cols-3 gap-3">
                {[
                  ["0%", "commission on experts' fees"],
                  [`₹${SITE.membershipFeeInr}`, "expert membership"],
                  ["Verified", "experts and institutions"],
                ].map(([k, v]) => (
                  <div key={v} className="rounded-2xl bg-canvas px-4 py-4">
                    <dt className="sr-only">{v}</dt>
                    <dd className="text-[21px] font-extrabold tracking-tight text-navy min-[400px]:text-2xl sm:text-[28px]">{k}</dd>
                    <dd className="mt-1 text-[13px] leading-snug text-muted sm:text-sm">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- Two paths */}
        <section className="mx-auto grid max-w-6xl gap-5 px-5 pt-14 pb-16 sm:px-6 md:grid-cols-2 lg:pb-24">
          <PathCard
            id="experts"
            tone="navy"
            eyebrow="For industry experts"
            title="Teach what you know. Get invited."
            points={[
              ["Profile ready in minutes", "AI reads your resume and fills it in. You check everything."],
              ["Found by institutions", "Institutions search by topic, city and format, and send you requests."],
              ["Verified blue tick", "Stand out as a trusted, reviewed professional."],
              ["Keep 100% of your fee", "You agree fees directly. InEdX takes no commission."],
            ]}
            cta={expertCta}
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
            cta={institutionCta}
            note="Use your official institution email"
          />
        </section>

        <FeaturedExperts />

        {/* ---------------------------------------------------------- Engagements */}
        <section className="relative border-y border-line bg-canvas">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead
              eyebrow="What experts do on InEdX"
              title="Every way industry can strengthen education"
              body="One platform for every kind of academic engagement, on campus or online."
            />
            <SpotlightGroup className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ENGAGEMENTS.map((e, i) => (
                <div key={e.title} data-spot className="spot reveal group surface relative flex gap-4 overflow-hidden p-6 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-20px_rgb(16_24_40/0.3)]">
                  <span
                    aria-hidden="true"
                    className={
                      "flex size-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 " +
                      (i % 2 ? "bg-teal-soft text-teal-text" : "bg-brand-soft text-brand")
                    }
                  >
                    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d={e.icon} />
                    </svg>
                  </span>
                  <div className="relative">
                    <h3 className="text-lg font-bold tracking-tight text-ink">{e.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{e.body}</p>
                  </div>
                </div>
              ))}
            </SpotlightGroup>
          </div>
        </section>

        {/* ---------------------------------------------------------- How it works */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="How it works" title="From profile to classroom in three steps" />
            <div className="mt-10">
              <AudienceSteps
                sets={[
                  {
                    id: "experts",
                    label: "I'm an expert",
                    steps: [
                      ["Create your profile", "Join, activate your membership and let AI build your profile from your resume."],
                      ["Get discovered", "Verified institutions find you by expertise and send requests for sessions."],
                      ["Accept and teach", "Accept the requests you like. Contact details are shared, and you agree the details directly."],
                    ],
                  },
                  {
                    id: "institutions",
                    label: "I'm an institution",
                    steps: [
                      ["Register and verify", "Sign up with your official institution email. We verify every institution."],
                      ["Search experts", "Filter by topic, industry, city, language, online or in person."],
                      ["Send a request", "Once the expert accepts, contact details are shared and you plan the session together."],
                    ],
                  },
                ]}
              />
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- Pricing */}
        <section id="pricing" className="scroll-mt-20 border-y border-line bg-canvas">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="Pricing" title="Simple and transparent" body="No commission. No surprises." />
            <div className="mx-auto mt-12 grid max-w-4xl items-stretch gap-6 md:grid-cols-2">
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
            <p className="mt-8 text-center text-sm text-muted">
              Prices in Indian Rupees.{" "}
              <Link href="/refunds" className="font-medium text-brand hover:underline">
                Cancellation & refund policy
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------- FAQ */}
        <section id="faq" className="scroll-mt-20">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
            <SectionHead eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-10 flex flex-col gap-3">
              {FAQ.map((f) => (
                <details key={f.q} className="faq reveal group surface px-5 transition-shadow open:shadow-[0_14px_34px_-18px_rgb(16_24_40/0.3)] sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-semibold text-ink">
                    <h3 className="font-sans text-base font-semibold [word-spacing:normal]">{f.q}</h3>
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-2 transition-[transform,background-color,color] duration-300 group-open:rotate-45 group-open:bg-brand group-open:text-white"
                      aria-hidden="true"
                    >
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </summary>
                  <p className="-mt-1 pb-5 text-[15px] leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-8 text-center text-[15px] text-muted">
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
            <div className="reveal relative isolate overflow-hidden rounded-[28px] bg-navy px-6 py-14 text-center text-white sm:px-12 sm:py-20">
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(55%_90%_at_100%_0%,rgb(19_163_138/0.55),transparent_70%),radial-gradient(60%_90%_at_0%_100%,rgb(32_63_190/0.9),transparent_70%)]" />
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(60%_80%_at_50%_50%,#000,transparent)]" />
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
                <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-[44px]">Your experience belongs in a classroom.</h2>
                <p className="text-lg text-white/80">Join India&apos;s growing network of industry experts teaching the next generation.</p>
                <div className="mt-2 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                  <Magnetic className="w-full sm:w-auto">
                    <Link href="/signup?as=expert" className="btn-white group w-full sm:w-auto">
                      Join as an expert
                      <Arrow />
                    </Link>
                  </Magnetic>
                  <Magnetic className="w-full sm:w-auto" strength={0.2}>
                    <Link href="/signup?as=institution" className="btn-outline-white w-full sm:w-auto">
                      Register your institution
                    </Link>
                  </Magnetic>
                </div>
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
          <li key={e.slug} className="reveal">
            <Tilt className="h-full rounded-2xl">
              <Link href={`/e/${e.slug}`} className="surface flex h-full flex-col items-center p-6 text-center transition-shadow hover:shadow-[0_20px_40px_-20px_rgb(16_24_40/0.3)]">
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
            </Tilt>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="reveal mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="text-3xl leading-tight font-bold tracking-tight text-balance text-ink sm:text-[40px]">{title}</h2>
      {body && <p className="text-lg leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
    </svg>
  );
}

function Check({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`flex size-5 shrink-0 items-center justify-center rounded-full ${dark ? "bg-white/15 text-[#5eead4]" : "bg-teal-soft text-teal-text"}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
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
    <Tilt className="reveal h-full rounded-3xl" max={5}>
      <div
        className={`tilt-glare relative flex h-full flex-col gap-6 overflow-hidden rounded-3xl bg-white p-7 sm:p-8 ${
          featured ? "shadow-[0_30px_60px_-30px_rgb(32_63_190/0.55)] ring-2 ring-brand" : "shadow-[0_20px_50px_-30px_rgb(16_24_40/0.3)] ring-1 ring-line"
        }`}
      >
        {featured && <span className="absolute top-6 right-6 rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">For experts</span>}
        <div>
          <p className="text-sm font-semibold text-brand">{label}</p>
          <p className="mt-3 text-[48px] leading-none font-extrabold tracking-tight text-ink">{price}</p>
          <p className="mt-2 text-[15px] text-muted">{note}</p>
        </div>
        <ul className="flex flex-col gap-3 border-t border-line pt-6">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-[15px] text-ink-2">
              <Check /> {f}
            </li>
          ))}
        </ul>
        {!hideCta && (
          <Link href={cta.href} className={`mt-auto w-full ${featured ? "btn-primary group" : "btn-ghost"}`}>
            {cta.label}
            {featured && <Arrow />}
          </Link>
        )}
      </div>
    </Tilt>
  );
}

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
  cta: { href: string; label: string };
  note: string;
}) {
  const dark = tone === "navy";
  return (
    <Tilt className="reveal h-full scroll-mt-24 rounded-[28px]" max={5}>
      <div
        id={id}
        className={
          dark
            ? "tilt-glare relative isolate flex h-full scroll-mt-24 flex-col overflow-hidden rounded-[28px] bg-navy p-6 text-white shadow-[0_30px_70px_-30px_rgb(11_31_102/0.75)] sm:p-9"
            : "tilt-glare relative isolate flex h-full scroll-mt-24 flex-col overflow-hidden rounded-[28px] bg-white p-6 text-ink shadow-[0_30px_70px_-34px_rgb(16_24_40/0.4)] ring-1 ring-line sm:p-9"
        }
      >
        {dark && <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_100%_0%,rgb(32_63_190/0.85),transparent_60%),radial-gradient(50%_50%_at_0%_100%,rgb(19_163_138/0.25),transparent_70%)]" />}
        {!dark && <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-teal to-brand" />}
        <p className={dark ? "text-sm font-semibold tracking-wide text-[#5eead4] uppercase" : "text-sm font-semibold tracking-wide text-teal-text uppercase"}>{eyebrow}</p>
        <h2 className="mt-2 text-[26px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{title}</h2>
        <ul className="mt-7 flex flex-col gap-4">
          {points.map(([t, b]) => (
            <li key={t} className="flex gap-3">
              <span className="mt-0.5">
                <Check dark={dark} />
              </span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className={dark ? "block text-[15px] leading-relaxed text-white/70" : "block text-[15px] leading-relaxed text-muted"}>{b}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col items-stretch gap-3 pt-8 sm:flex-row sm:items-center">
          <Link href={cta.href} className={dark ? "btn-white group" : "btn-primary group"}>
            {cta.label}
            <Arrow />
          </Link>
          <span className={dark ? "text-center text-sm text-white/60 sm:text-left" : "text-center text-sm text-muted sm:text-left"}>{note}</span>
        </div>
      </div>
    </Tilt>
  );
}
