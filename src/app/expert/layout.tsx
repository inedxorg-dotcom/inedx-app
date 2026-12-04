import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Logo, LogoMark } from "@/components/brand/logo";
import { AccountMenu } from "@/components/app/account-menu";
import { ExpertNav } from "@/components/expert/expert-nav";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ExpertLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("expert");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/expert" aria-label="InEdX home" className="flex items-center">
            <span className="hidden sm:block">
              <Logo height={24} />
            </span>
            <span className="sm:hidden">
              <LogoMark height={28} />
            </span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            <ExpertNav />
            <span className="mx-2 h-8 w-px bg-line" aria-hidden="true" />
            <AccountMenu
              profile={profile}
              links={[
                { href: "/expert/profile", label: "Edit profile" },
                { href: "/expert/receipt", label: "Payment receipt" },
              ]}
            />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
