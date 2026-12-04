import type { Metadata } from "next";
import Link from "next/link";
import { loadExpertBundle, profileStrength } from "@/lib/expert";
import { Avatar } from "@/components/ui/avatar";
import { Badge, VerifiedTick } from "@/components/ui/badge";
import { CopyLink } from "@/components/expert/copy-link";
import { StrengthMeter } from "@/components/expert/strength-meter";

export const metadata: Metadata = { title: "Home" };

export default async function ExpertHome() {
  const b = await loadExpertBundle();
  const { profile, expert } = b;
  const strength = profileStrength(b);
  const todo = strength.items.filter((i) => !i.done);
  const firstName = profile.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4">
        <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <div className="h-16 bg-navy" />
          <div className="-mt-9 flex flex-col gap-3 px-5 pb-5">
            <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={72} className="ring-4 ring-white" />
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-semibold text-ink">{profile.full_name || "Your name"}</h1>
                {profile.is_verified && <VerifiedTick />}
              </div>
              <p className="text-sm text-ink-2">{expert.headline || "Add a headline to your profile"}</p>
              {expert.city && <p className="mt-0.5 text-sm text-muted">{expert.city}</p>}
            </div>
            <Badge tone="success" className="w-fit">
              Member since{" "}
              {new Date(expert.membership_paid_at ?? Date.now()).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
            </Badge>
            <div className="flex gap-2 border-t border-line pt-3">
              <Link
                href="/expert/profile"
                className="flex h-9 flex-1 items-center justify-center rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover"
              >
                Edit profile
              </Link>
              {expert.is_public && (
                <Link
                  href={`/e/${expert.slug}`}
                  target="_blank"
                  className="flex h-9 flex-1 items-center justify-center rounded-lg border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-canvas"
                >
                  View public
                </Link>
              )}
            </div>
          </div>
        </section>
        <StrengthMeter score={strength.score} />
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight">Welcome, {firstName}</h2>
          <p className="text-[15px] text-muted">
            {strength.score >= 90
              ? "Your profile is ready for colleges."
              : "A complete profile is what gets you invited. Here's what's left."}
          </p>
        </section>

        {!expert.profile_setup_done && (
          <Link
            href="/expert/setup"
            className="flex items-center justify-between gap-4 rounded-card border border-brand/30 bg-brand-soft p-5 hover:border-brand"
          >
            <div>
              <p className="font-semibold text-ink">Fill your profile from your resume</p>
              <p className="text-sm text-ink-2">Upload a PDF or your LinkedIn export and we&apos;ll do the typing.</p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-brand">Start →</span>
          </Link>
        )}

        {todo.length > 0 && (
          <section className="rounded-card border border-line bg-white shadow-card">
            <h3 className="border-b border-line px-5 py-4 text-base font-semibold">Complete your profile</h3>
            <ul>
              {todo.map((i) => (
                <li key={i.label} className="border-b border-line last:border-0">
                  <Link href={i.href} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px] hover:bg-canvas">
                    <span className="flex items-center gap-3 text-ink-2">
                      <span className="size-5 rounded-full border-2 border-line-strong" aria-hidden="true" />
                      {i.label}
                    </span>
                    <span className="text-sm text-muted">+{i.weight}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {expert.is_public && (
          <section className="flex flex-col gap-3 rounded-card border border-line bg-white p-5 shadow-card">
            <div>
              <h3 className="text-base font-semibold">Share your profile</h3>
              <p className="mt-1 text-sm text-muted">
                Add it to your LinkedIn &quot;Featured&quot; section and email signature. Your contact details stay hidden.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-2 text-sm text-ink-2">/e/{expert.slug}</code>
              <CopyLink path={`/e/${expert.slug}`} />
            </div>
          </section>
        )}

        <section className="rounded-card border border-line bg-white p-5 shadow-card">
          <h3 className="text-base font-semibold">Opportunities from colleges</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            We&apos;re onboarding verified institutions now. When a college wants you for a session, you&apos;ll see the
            request here and by email. Phone and email are shared only when you accept.
          </p>
        </section>

        <p className="text-sm text-muted">
          Membership: one-time, active ·{" "}
          <Link href="/expert/receipt" className="font-semibold text-brand hover:underline">
            View receipt
          </Link>
        </p>
      </div>
    </div>
  );
}
