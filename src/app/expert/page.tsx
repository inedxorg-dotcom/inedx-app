import type { Metadata } from "next";
import Link from "next/link";
import { loadExpertBundle, profileStrength } from "@/lib/expert";
import { displayName, firstName, greeting } from "@/lib/names";
import { ProfileHero } from "@/components/expert/profile-hero";
import { ShareProfileButton } from "@/components/expert/share-profile";
import { BriefcaseIcon, CheckCircle, ChevronRight, EyeIcon, LinkIcon, ShieldIcon, SparkIcon, UploadIcon } from "@/components/app/icons";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Home" };

export default async function ExpertHome() {
  const b = await loadExpertBundle();
  const { profile, expert } = b;
  const strength = profileStrength(b);
  const todo = strength.items.filter((i) => !i.done);
  const name = displayName(profile.full_name) ?? "Your name";
  const level = strength.score >= 90 ? "All-star" : strength.score >= 70 ? "Strong" : strength.score >= 40 ? "Getting there" : "Just started";

  return (
    <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-8">
      {/* ---------- left: you ---------- */}
      <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
        <div className="lg:hidden">
          <p className="text-sm font-medium text-muted">{greeting()},</p>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{firstName(profile.full_name) ?? "there"}</h1>
        </div>

        <ProfileHero
          name={name}
          email={profile.email}
          avatarUrl={profile.avatar_url}
          verified={profile.is_verified}
          headline={expert.headline}
          city={expert.city}
          industry={expert.industry}
        >
          <div className="flex gap-2">
            {expert.is_public ? (
              <>
                <ShareProfileButton path={`/e/${expert.slug}`} name={name} className="flex-1" label="Share" />
                <Link
                  href={`/e/${expert.slug}`}
                  target="_blank"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-canvas"
                >
                  <EyeIcon className="size-[18px]" />
                  View
                </Link>
              </>
            ) : (
              <Link
                href="/expert/profile#link"
                className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Make my profile public
              </Link>
            )}
            <Link
              href="/expert/profile"
              className="inline-flex h-10 items-center justify-center rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-canvas"
            >
              Edit
            </Link>
          </div>
        </ProfileHero>

        {/* status tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <Tile label="Strength" value={`${strength.score}%`} sub={level} tone={strength.score >= 70 ? "teal" : "brand"} />
          <Tile label="Visibility" value={expert.is_public ? "Public" : "Hidden"} sub={expert.is_public ? "Colleges can see you" : "Only you"} tone={expert.is_public ? "teal" : "warn"} />
          <Tile label="Blue tick" value={profile.is_verified ? "Verified" : "Pending"} sub={profile.is_verified ? "By InEdX" : "Under review"} tone={profile.is_verified ? "brand" : "muted"} />
        </div>
      </aside>

      {/* ---------- right: what to do ---------- */}
      <div className="flex min-w-0 flex-col gap-5">
        <div className="hidden lg:block">
          <p className="text-sm font-medium text-muted">{greeting()},</p>
          <h1 className="text-[28px] font-bold tracking-tight text-ink">{firstName(profile.full_name) ?? "there"}</h1>
        </div>

        {!expert.profile_setup_done && (
          <Link href="/expert/setup" className="group flex items-center gap-4 rounded-2xl border border-brand/25 bg-brand-soft p-4 sm:p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <UploadIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">Fill your profile from your resume</span>
              <span className="block text-sm text-ink-2">Upload a PDF or LinkedIn export. AI does the typing.</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-brand transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}

        {todo.length > 0 ? (
          <Card>
            <div className="flex items-start justify-between gap-4 p-5 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">Complete your profile</h2>
                <p className="mt-0.5 text-sm text-muted">Complete profiles get invited first.</p>
              </div>
              <Ring score={strength.score} />
            </div>
            <ul className="border-t border-line">
              {todo.slice(0, 5).map((i) => (
                <li key={i.label} className="border-b border-line last:border-0">
                  <Link href={i.href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-canvas">
                    <span className="size-5 shrink-0 rounded-full border-2 border-line-strong" aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-[15px] text-ink-2">{i.label}</span>
                    <span className="shrink-0 rounded-full bg-teal-soft px-2 py-0.5 text-xs font-semibold text-teal-text">+{i.weight}%</span>
                    <ChevronRight className="size-4 shrink-0 text-subtle" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Card className="flex items-center gap-4 p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
              <SparkIcon className="size-6" />
            </span>
            <div>
              <h2 className="font-semibold text-ink">Your profile is All-star</h2>
              <p className="text-sm text-muted">It&apos;s complete and ready for colleges. Keep it fresh as your work grows.</p>
            </div>
          </Card>
        )}

        <Card className="p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <BriefcaseIcon className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-ink">Opportunities from colleges</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                No invitations yet. We&apos;re onboarding verified colleges now. When one wants you for a session,
                you&apos;ll see it here and get an email.
              </p>
              <Link href="/expert/opportunities" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                How invitations work <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        </Card>

        {expert.is_public && (
          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
                <LinkIcon className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-ink">Get noticed faster</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Add your InEdX link to your LinkedIn &quot;Featured&quot; section and email signature. Your phone and email
                  stay private.
                </p>
                <p className="mt-3 truncate rounded-xl bg-canvas px-3 py-2.5 font-mono text-sm text-ink-2">/e/{expert.slug}</p>
                <ShareProfileButton path={`/e/${expert.slug}`} name={name} label="Share my profile" className="mt-3 w-full sm:w-auto" />
              </div>
            </div>
          </Card>
        )}

        <Card className="flex items-center gap-4 p-5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-2">
            <ShieldIcon className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink">Lifetime membership · Active</h2>
            <p className="text-sm text-muted">
              One-time payment. No renewals.{" "}
              <Link href="/expert/receipt" className="font-semibold text-brand hover:underline">
                View receipt
              </Link>
            </p>
          </div>
          <CheckCircle className="size-6 shrink-0 text-teal" />
        </Card>
      </div>
    </div>
  );
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("overflow-hidden rounded-2xl border border-line bg-white", className)}>{children}</section>;
}

const TONES = {
  teal: "text-teal-text",
  brand: "text-brand",
  warn: "text-warn",
  muted: "text-ink-2",
};

function Tile({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: keyof typeof TONES }) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-white px-3 py-3">
      <span className="truncate text-[11px] font-semibold tracking-wide text-subtle uppercase">{label}</span>
      <span className={cn("mt-1 truncate text-base font-bold", TONES[tone])}>{value}</span>
      <span className="truncate text-xs text-muted">{sub}</span>
    </div>
  );
}

function Ring({ score }: { score: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-14 shrink-0" role="img" aria-label={`Profile ${score}% complete`}>
      <svg viewBox="0 0 56 56" className="size-14 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-line)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={score >= 70 ? "var(--color-teal)" : "var(--color-brand)"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-ink tabular-nums">{score}%</span>
    </div>
  );
}
