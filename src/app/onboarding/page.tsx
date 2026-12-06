import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isPersonalEmail } from "@/lib/email-domains";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { ExpertStart, InstitutionForm } from "./forms";
import { createClient } from "@/lib/supabase/server";
import type { DirectoryHit } from "@/components/institution/institution-search";
import { SetPasswordForm } from "@/components/app/set-password-form";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false } };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string }>;
}) {
  const { user, profile } = await getSession();
  if (!user || !profile) redirect("/login");
  if (profile.status === "suspended") redirect("/suspended");
  if (profile.role) redirect(profile.role === "expert" ? "/expert" : "/institution");

  const { as } = await searchParams;
  const personalEmail = isPersonalEmail(profile.email);
  // Official email that belongs to a listed institution: we already know who they are.
  const match = personalEmail ? null : await institutionForEmail(profile.email);
  const asked = as === "institution" ? "institution" : as === "expert" ? "expert" : null;
  // Personal emails (Gmail etc.) can't register an institution, so they're experts unless they say otherwise.
  const audience = asked ?? (match ? "institution" : personalEmail ? "expert" : null);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo height={26} />
          <form action="/auth/signout" method="post">
            <button className="text-sm font-medium text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-12">
        {profile.is_admin && (
          <section className="flex flex-col gap-4 rounded-card border border-brand/25 bg-white p-6 shadow-card">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold">Admin console</h2>
              <p className="text-[15px] leading-relaxed text-muted">
                This is an admin account. Set a password for the admin console here. You don&apos;t need to choose
                expert or institution below. After signing in to the console, you&apos;ll add a 6-digit code from an
                authenticator app.
              </p>
            </div>
            <SetPasswordForm />
            <Link
              href="/admin"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-brand text-[15px] font-semibold text-brand hover:bg-brand-soft"
            >
              Open admin console
            </Link>
          </section>
        )}

        {audience ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted">Signed in as {profile.email}</p>
            <h1 className="text-[28px] font-bold tracking-tight">
              {audience === "institution" ? "Set up your institution" : "Join as an industry expert"}
            </h1>
            <p className="text-[15px] text-muted">
              {audience === "institution" ? "Are you an industry expert instead? " : "Do you represent an institution instead? "}
              <Link
                href={`/onboarding?as=${audience === "institution" ? "expert" : "institution"}`}
                replace
                className="font-semibold text-brand hover:underline"
              >
                {audience === "institution" ? "Join as an expert" : "Set up an institution"}
              </Link>
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-muted">Signed in as {profile.email}</p>
              <h1 className="text-[28px] font-bold tracking-tight">How will you use InEdX?</h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Choice
                href="/onboarding?as=expert"
                title="I'm an industry expert"
                body="Take guest lectures, workshops, FDPs and advisory work with institutions."
              />
              <Choice
                href="/onboarding?as=institution"
                title="I represent an institution"
                body="Find verified experts for your students and faculty. Free."
              />
            </div>
          </>
        )}

        {audience === "expert" && (
          <section className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 shadow-card">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold">Expert membership</h2>
              <p className="text-[15px] leading-relaxed text-muted">
                Next you&apos;ll activate your membership with a fee of{" "}
                <span className="font-semibold text-ink">₹299</span>, then build your profile.
                Your phone and email are never shown on your public profile.
              </p>
            </div>
            <ExpertStart />
          </section>
        )}

        {audience === "institution" &&
          (personalEmail ? (
            <section className="flex flex-col gap-4 rounded-card border border-warn/30 bg-warn-soft p-6">
              <h2 className="text-lg font-semibold text-ink">Use your official institution email</h2>
              <p className="text-[15px] leading-relaxed text-ink-2">
                You&apos;re signed in with <span className="font-semibold">{profile.email}</span>, a personal
                address. Institutions must register with their official email (for example
                name@yourinstitution.edu.in) so we can verify them.
              </p>
              <form action="/auth/signout" method="post">
                <button className="h-11 rounded-lg bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover">
                  Sign out and use official email
                </button>
              </form>
            </section>
          ) : (
            <section className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 shadow-card">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-semibold">{match ? "Is this your institution?" : "Find your institution"}</h2>
                <p className="text-[15px] leading-relaxed text-muted">
                  {match ? "We matched it from your email. Tap Change if it's not right. " : "Search for your university, college or institute. "}
                  If it&apos;s missing, you can add it. When your
                  official email matches your institution, you&apos;re verified straight away; otherwise our team
                  checks it by hand. InEdX is free for institutions.
                </p>
              </div>
              <InstitutionForm match={match} />
            </section>
          ))}
      </main>
    </div>
  );
}

function Choice({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      replace
      className={cn("flex flex-col gap-1.5 rounded-card border border-line bg-white p-5 transition-colors hover:border-line-strong")}
    >
      <span className="text-base font-semibold text-ink">{title}</span>
      <span className="text-sm leading-relaxed text-muted">{body}</span>
    </Link>
  );
}

/** The listed institution whose email domain matches this address (only when exactly one does). */
async function institutionForEmail(email: string): Promise<DirectoryHit | null> {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (!domain || /(^|\.)(student|students|stu|alumni|learner)s?\./.test(domain)) return null;
  // cse.christuniversity.in also belongs to christuniversity.in
  const parts = domain.split(".");
  const candidates = parts.slice(0, -1).map((_, i) => parts.slice(i).join(".")).filter((d) => d.includes("."));
  const supabase = await createClient();
  const { data } = await supabase
    .from("directory")
    .select("id, slug, name, short_name, kind, category, city, state, country, is_partner")
    .eq("status", "approved")
    .overlaps("domains", candidates)
    .limit(2);
  return data?.length === 1 ? (data[0] as DirectoryHit) : null;
}
