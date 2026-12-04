"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import {
  BriefcaseIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  ProfileIcon,
  ReceiptIcon,
  EyeIcon,
} from "@/components/app/icons";

type Tab = {
  href: string;
  label: string;
  icon: (p: { className?: string; filled?: boolean }) => React.ReactNode;
  match: (p: string) => boolean;
};

const TABS: Tab[] = [
  { href: "/expert", label: "Home", icon: HomeIcon, match: (p) => p === "/expert" },
  {
    href: "/expert/profile",
    label: "Profile",
    icon: ProfileIcon,
    match: (p) => p.startsWith("/expert/profile") || p.startsWith("/expert/setup"),
  },
  {
    href: "/expert/opportunities",
    label: "Opportunities",
    icon: BriefcaseIcon,
    match: (p) => p.startsWith("/expert/opportunities"),
  },
  {
    href: "/expert/account",
    label: "Account",
    icon: MenuIcon,
    match: (p) => p.startsWith("/expert/account") || p.startsWith("/expert/receipt"),
  },
];

type Person = { full_name: string | null; email: string; avatar_url: string | null };

export function ExpertAppShell({
  person,
  displayName,
  slug,
  isPublic,
  paid,
  children,
}: {
  person: Person;
  displayName: string;
  slug: string | null;
  isPublic: boolean;
  paid: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-white">
      {/* ---------- top bar ---------- */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <Link href={paid ? "/expert" : "/expert/activate"} aria-label="InEdX home" className="flex shrink-0 items-center">
            <Logo height={24} />
          </Link>

          {paid && (
            <nav aria-label="Main" className="hidden h-full items-stretch lg:flex">
              {TABS.slice(0, 3).map((t) => {
                const active = t.match(pathname);
                const Icon = t.icon;
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex w-28 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors",
                      active ? "text-ink" : "text-subtle hover:text-ink",
                    )}
                  >
                    <Icon className="size-6" filled={active} />
                    {t.label}
                    {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-ink" />}
                  </Link>
                );
              })}
              <span className="mx-3 my-3 w-px bg-line" aria-hidden="true" />
              <DesktopMenu person={person} displayName={displayName} slug={slug} isPublic={isPublic} />
            </nav>
          )}

          {/* phone: avatar opens the Account tab */}
          <Link
            href={paid ? "/expert/account" : "#"}
            aria-label="Your account"
            className={cn("rounded-full lg:hidden", !paid && "pointer-events-none")}
          >
            <Avatar name={person.full_name} email={person.email} src={person.avatar_url} size={32} />
          </Link>
          {!paid && (
            <form action="/auth/signout" method="post" className="hidden lg:block">
              <button className="text-sm font-semibold text-muted hover:text-ink">Sign out</button>
            </form>
          )}
        </div>
      </header>

      <main
        className={cn(
          "mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6 lg:pt-8",
          paid ? "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-16" : "pb-16",
        )}
      >
        {children}
      </main>

      {/* ---------- phone bottom tab bar ---------- */}
      {paid && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-white/90 lg:hidden"
        >
          <ul className="mx-auto grid h-16 max-w-md grid-cols-4">
            {TABS.map((t) => {
              const active = t.match(pathname);
              const Icon = t.icon;
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                      active ? "text-ink" : "text-subtle",
                    )}
                  >
                    {active && <span className="absolute top-0 h-0.5 w-10 rounded-full bg-ink" />}
                    <Icon className="size-6" filled={active} />
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

function DesktopMenu({ person, displayName, slug, isPublic }: { person: Person; displayName: string; slug: string | null; isPublic: boolean }) {
  return (
    <details className="group relative flex">
      <summary className="flex w-24 cursor-pointer list-none flex-col items-center justify-center gap-0.5 text-xs font-medium text-subtle hover:text-ink [&::-webkit-details-marker]:hidden">
        <Avatar name={person.full_name} email={person.email} src={person.avatar_url} size={24} />
        <span className="flex items-center gap-0.5">
          Me
          <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
      </summary>
      <div className="absolute top-full right-0 z-40 mt-1 w-72 overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
        <div className="flex items-center gap-3 p-4">
          <Avatar name={person.full_name} email={person.email} src={person.avatar_url} size={48} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{displayName}</p>
            <p className="truncate text-sm text-muted">{person.email}</p>
          </div>
        </div>
        <div className="px-4 pb-3">
          <Link
            href="/expert/profile"
            className="flex h-8 items-center justify-center rounded-full border border-brand text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            Edit profile
          </Link>
        </div>
        <div className="border-t border-line py-1">
          {isPublic && slug && (
            <MenuLink href={`/e/${slug}`} external icon={<EyeIcon className="size-5" />}>
              View public profile
            </MenuLink>
          )}
          <MenuLink href="/expert/receipt" icon={<ReceiptIcon className="size-5" />}>
            Payment receipt
          </MenuLink>
          <MenuLink href="/expert/account" icon={<MenuIcon className="size-5" />}>
            Account & help
          </MenuLink>
        </div>
        <form action="/auth/signout" method="post" className="border-t border-line py-1">
          <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-ink-2 hover:bg-canvas">
            <LogoutIcon className="size-5 text-subtle" />
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}

function MenuLink({ href, icon, children, external }: { href: string; icon: React.ReactNode; children: React.ReactNode; external?: boolean }) {
  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-ink-2 hover:bg-canvas"
    >
      <span className="text-subtle">{icon}</span>
      {children}
    </Link>
  );
}
