import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, homePathFor } from "@/lib/auth";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default async function SuspendedPage() {
  const { profile } = await getSession();
  if (!profile) redirect("/login");
  if (profile.status !== "suspended") redirect(homePathFor(profile));

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="flex w-full max-w-md flex-col gap-5 rounded-card border border-line bg-white p-8 shadow-card">
        <Logo height={26} />
        <h1 className="text-xl font-bold">Your account is suspended</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          Access to {profile.email} has been paused by the InEdX team. If you think this is a mistake,
          write to <a className="font-semibold text-brand" href="mailto:support@inedx.org">support@inedx.org</a>.
        </p>
        <form action="/auth/signout" method="post">
          <button className="text-sm font-semibold text-muted hover:text-ink">Sign out</button>
        </form>
      </div>
    </main>
  );
}
