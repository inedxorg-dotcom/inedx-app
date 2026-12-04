import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getSession, homePathFor } from "@/lib/auth";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string }>;
}) {
  const { user, profile } = await getSession();
  if (user) redirect(homePathFor(profile));

  const { as } = await searchParams;
  const audience = as === "institution" ? "institution" : "expert";

  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label="Account type" className="grid grid-cols-2 rounded-lg bg-canvas p-1">
        <Tab href="/signup?as=expert" active={audience === "expert"}>
          I&apos;m an expert
        </Tab>
        <Tab href="/signup?as=institution" active={audience === "institution"}>
          I&apos;m an institution
        </Tab>
      </div>
      <AuthForm key={audience} mode="signup" audience={audience} />
    </div>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      role="tab"
      aria-selected={active}
      replace
      className={cn(
        "flex h-10 items-center justify-center rounded-md text-sm font-semibold transition-colors",
        active ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
