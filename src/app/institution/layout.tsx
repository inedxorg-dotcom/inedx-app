import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Logo } from "@/components/brand/logo";
import { AccountMenu } from "@/components/app/account-menu";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function InstitutionLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("institution");

  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-16 items-center justify-between px-5 lg:h-auto lg:flex-col lg:items-start lg:gap-8 lg:py-6">
          <Link href="/institution" aria-label="InEdX home">
            <Logo height={24} />
          </Link>
          <nav aria-label="Institution" className="hidden w-full flex-col gap-1 lg:flex">
            <Link
              href="/institution"
              aria-current="page"
              className="rounded-lg bg-brand-soft px-3 py-2.5 text-sm font-semibold text-brand"
            >
              Dashboard
            </Link>
          </nav>
          <div className="lg:hidden">
            <AccountMenu profile={profile} />
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden h-16 items-center justify-end border-b border-line bg-white px-8 lg:flex">
          <AccountMenu profile={profile} />
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
