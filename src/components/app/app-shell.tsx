"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { AppUIProvider } from "@/components/app/app-ui";
import { HelpSheet } from "@/components/app/help";
import { Tour, type TourStep } from "@/components/app/tour";
import { DownloadIcon, InstallButton, useInstall } from "@/components/app/install";
import { cn } from "@/lib/cn";
import { Dialog } from "@/components/ui/dialog";
import { Confetti } from "@/components/ui/confetti";
import { ShareProfileButton } from "@/components/expert/share-profile";
import {
  BookmarkIcon,
  BriefcaseIcon,
  BuildingIcon,
  EyeIcon,
  InboxIcon,
  SearchIcon,
  UsersIcon,
  HelpIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  ProfileIcon,
  ReceiptIcon,
} from "@/components/app/icons";

type Variant = "expert" | "institution";
type Tab = {
  href: string;
  label: string;
  tour?: string;
  icon: (p: { className?: string; filled?: boolean }) => React.ReactNode;
  match: (p: string) => boolean;
};

const EXPERT_TABS: Tab[] = [
  { href: "/expert", label: "Home", icon: HomeIcon, match: (p) => p === "/expert" },
  {
    href: "/expert/profile",
    label: "Profile",
    tour: "nav-profile",
    icon: ProfileIcon,
    match: (p) => p.startsWith("/expert/profile") || p.startsWith("/expert/setup"),
  },
  {
    href: "/expert/requests",
    label: "Requests",
    tour: "nav-requests",
    icon: InboxIcon,
    match: (p) => p.startsWith("/expert/requests"),
  },
  {
    href: "/expert/openings",
    label: "Openings",
    tour: "nav-openings",
    icon: BriefcaseIcon,
    match: (p) => p.startsWith("/expert/openings"),
  },
  {
    href: "/expert/account",
    label: "Account",
    icon: MenuIcon,
    match: (p) => p.startsWith("/expert/account") || p.startsWith("/expert/receipt"),
  },
];

const INSTITUTION_TABS: Tab[] = [
  { href: "/institution", label: "Home", icon: HomeIcon, match: (p) => p === "/institution" },
  {
    href: "/institution/experts",
    label: "Find experts",
    tour: "nav-experts",
    icon: SearchIcon,
    match: (p) => p.startsWith("/institution/experts"),
  },
  {
    href: "/institution/requests",
    label: "Requests",
    tour: "nav-requests",
    icon: InboxIcon,
    match: (p) => p.startsWith("/institution/requests"),
  },
  {
    href: "/institution/saved",
    label: "Saved",
    tour: "nav-saved",
    icon: BookmarkIcon,
    match: (p) => p.startsWith("/institution/saved"),
  },
];

type Person = { full_name: string | null; email: string; avatar_url: string | null };

export function AppShell({
  variant,
  userId,
  person,
  displayName,
  subtitle,
  verified = false,
  slug = null,
  isPublic = false,
  paid = true,
  badges = {},
  children,
}: {
  variant: Variant;
  userId: string;
  person: Person;
  displayName: string;
  /** Second line in the account menu, e.g. the institution's name. */
  subtitle?: string | null;
  verified?: boolean;
  slug?: string | null;
  isPublic?: boolean;
  /** Expert: membership paid. Institution: verified and approved (may search and send requests). */
  paid?: boolean;
  /** Small counts on tabs, keyed by tab link, e.g. { "/expert/requests": 2 }. */
  badges?: Record<string, number>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const tabs = !paid ? [] : variant === "expert" ? EXPERT_TABS : INSTITUTION_TABS;
  const home = variant === "expert" ? (paid ? "/expert" : "/expert/activate") : "/institution";
  const publicHref = variant === "expert" && isPublic && slug ? `/e/${slug}` : null;

  const [helpOpen, setHelpOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  // Institutions get a fresh tour once verified (the screens change).
  const tourKey = variant === "expert" ? `inedx-tour-v1:${userId}` : `inedx-tour-inst-${paid ? "active" : "pending"}:${userId}`;

  const startTour = useCallback(() => setTourOpen(true), []);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeTour = useCallback(() => {
    setTourOpen(false);
    try {
      localStorage.setItem(tourKey, "done");
    } catch {
      /* private mode: fine, the tour may show again */
    }
  }, [tourKey]);

  // First visit to the home screen: show the tour once.
  useEffect(() => {
    if ((variant === "expert" && !paid) || pathname !== home) return;
    let seen = "done";
    try {
      seen = localStorage.getItem(tourKey) ?? "";
    } catch {
      /* ignore */
    }
    if (seen) return;
    const t = setTimeout(() => setTourOpen(true), 600);
    return () => clearTimeout(t);
  }, [variant, paid, pathname, home, tourKey]);

  const first = displayName.split(/\s+/)[0];
  const steps: TourStep[] =
    variant === "expert"
      ? [
          { title: `Welcome to InEdX, ${first}`, body: "Here's a quick look around. It takes less than a minute." },
          { target: "nav-profile", title: "Your profile", body: "This is what institutions will see. Tap the pencil on any section to edit it." },
          { target: "home-next", title: "What to do next", body: "We list what's still missing from your profile, so you always know the next step." },
          {
            target: "nav-requests",
            title: "Requests",
            body: "When a verified institution invites you for a lecture, workshop or FDP, it shows here. Accept or decline with one tap.",
          },
          {
            target: "nav-openings",
            title: "Openings",
            body: "Training and teaching work shared by the InEdX team. Tap \"I'm interested\" on the ones you want.",
          },
          { target: "help", title: "Help, any time", body: "Answers to common questions, our contact details, and this tour again." },
          { target: "me", title: "Your account", body: "Your public profile, payment receipt and sign out are all here." },
        ]
      : paid
        ? [
            { title: `Welcome to InEdX, ${first}`, body: "Here's a quick look around. It takes less than a minute." },
            { target: "nav-experts", title: "Find experts", body: "Search verified industry experts by topic, skill, city and format." },
            { target: "nav-saved", title: "Saved lists", body: "Save experts into lists your whole team can see, like \"FDP 2027\"." },
            { target: "nav-requests", title: "Requests", body: "Send a request in a few taps. Contact details are shared once the expert accepts." },
            { target: "help", title: "Help, any time", body: "Answers to common questions, our contact details, and this tour again." },
            { target: "me", title: "Your account", body: "Your institution page, team and sign out are here." },
          ]
        : [
          { title: `Welcome to InEdX, ${first}`, body: "Here's a quick look around. It takes less than a minute." },
          { target: "inst-status", title: "Your verification", body: "Our team checks every institution. Your status shows here." },
          { target: "help", title: "Help, any time", body: "Answers to common questions, our contact details, and this tour again." },
          { target: "me", title: "Your account", body: "Your details and sign out are here." },
        ];

  return (
    <AppUIProvider publicHref={publicHref} startTour={startTour} openHelp={openHelp}>
      <div className="min-h-dvh bg-canvas">
        {/* ---------- top bar ---------- */}
        <header className="sticky top-0 z-30 border-b border-line bg-white pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6 lg:h-16">
            <Link href={home} aria-label="InEdX home" className="mr-auto flex shrink-0 items-center rounded-md">
              <Logo height={24} />
            </Link>

            {tabs.length > 0 && (
              <nav aria-label="Main" className="hidden h-full items-stretch lg:flex">
                {(variant === "expert" ? tabs.filter((t) => t.href !== "/expert/account") : tabs).map((t) => (
                  <TopTab key={t.href} tab={t} active={t.match(pathname)} count={badges[t.href] ?? 0} />
                ))}
              </nav>
            )}

            <InstallButton iconOnly label="Install the InEdX app" />

            {/* Help: icon on phones, icon + label on desktop */}
            <button
              type="button"
              data-tour="help"
              onClick={openHelp}
              aria-label="Help"
              className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line lg:h-full lg:w-20 lg:flex-col lg:gap-0.5 lg:rounded-none lg:text-xs lg:font-medium lg:text-subtle lg:hover:bg-transparent lg:hover:text-ink"
            >
              <HelpIcon className="size-6" />
              <span className="hidden lg:block">Help</span>
            </button>

            <span className="mx-1 hidden h-8 w-px bg-line lg:block" aria-hidden="true" />

            <MeMenu
              variant={variant}
              person={person}
              displayName={displayName}
              subtitle={subtitle}
              verified={verified}
              paid={paid}
              publicHref={publicHref}
              onHelp={openHelp}
            />
          </div>
        </header>

        <main
          className={cn(
            "mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6 lg:pt-8",
            tabs.length ? "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-16" : "pb-16",
          )}
        >
          {children}
        </main>

        {/* ---------- phone bottom tab bar ---------- */}
        {tabs.length > 0 && (
          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <ul className="mx-auto grid h-[60px] max-w-lg" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
              {tabs.map((t) => {
                const active = t.match(pathname);
                const Icon = t.icon;
                return (
                  <li key={t.href} className="flex">
                    <Link
                      href={t.href}
                      data-tour={t.tour}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors active:bg-canvas",
                        active ? "text-ink" : "text-subtle",
                      )}
                    >
                      {active && <span className="absolute top-0 h-[3px] w-12 rounded-b-full bg-ink" />}
                      <span className="relative">
                        <Icon className="size-6" filled={active} />
                        <CountDot count={badges[t.href] ?? 0} />
                      </span>
                      <span className={cn(active && "font-semibold")}>{t.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      {variant === "expert" && paid && verified && (
        <VerifiedCelebration userId={userId} tourKey={tourKey} blocked={tourOpen || helpOpen} publicHref={publicHref} name={displayName} />
      )}
      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} variant={variant} onStartTour={startTour} />
      <Tour steps={steps} open={tourOpen} onClose={closeTour} />
    </AppUIProvider>
  );
}

/** One-time "You're verified" message, the first time an expert opens the app after getting the blue tick. */
function VerifiedCelebration({
  userId,
  tourKey,
  blocked,
  publicHref,
  name,
}: {
  userId: string;
  tourKey: string;
  blocked: boolean;
  publicHref: string | null;
  name: string;
}) {
  const key = `inedx-verified-seen:${userId}`;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (blocked) return;
    try {
      if (localStorage.getItem(key)) return;
      if (!localStorage.getItem(tourKey)) return; // first visit: let the tour go first
    } catch {
      return;
    }
    const t = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(t);
  }, [blocked, key, tourKey]);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <Dialog open={open} onClose={close} label="You're verified">
      <div className="relative flex flex-col items-center px-6 pt-8 pb-2 text-center">
        {open && <Confetti pieces={48} />}
        <span className="animate-pop flex size-20 items-center justify-center rounded-full bg-brand-soft">
          <VerifiedTick size={52} />
        </span>
        <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink">You&apos;re verified!</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
          Our team reviewed your profile and added the InEdX blue tick. It now shows next to your name.
        </p>
      </div>
      <div className="flex flex-col gap-2 px-6 pt-4 pb-6">
        {publicHref ? (
          <ShareProfileButton path={publicHref} name={name} label="Share your profile" className="h-11 w-full" />
        ) : (
          <Link
            href="/expert/profile#link"
            onClick={close}
            className="flex h-11 items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Make your profile public
          </Link>
        )}
        <button type="button" autoFocus onClick={close} className="h-11 rounded-full text-[15px] font-semibold text-ink-2 hover:bg-canvas">
          Done
        </button>
      </div>
    </Dialog>
  );
}

/** Red count bubble on a tab icon (new requests). */
function CountDot({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#CC1016] px-1 text-[11px] leading-none font-semibold text-white ring-2 ring-white">
      <span className="sr-only">, </span>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function TopTab({ tab, active, count = 0 }: { tab: Tab; active: boolean; count?: number }) {
  const Icon = tab.icon;
  return (
    <Link
      href={tab.href}
      data-tour={tab.tour}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex w-24 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors xl:w-28",
        active ? "text-ink" : "text-subtle hover:text-ink",
      )}
    >
      <span className="relative">
        <Icon className="size-6" filled={active} />
        <CountDot count={count} />
      </span>
      {tab.label}
      {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-ink" />}
    </Link>
  );
}

/** Profile photo at the top right. Opens an account card (Google-style), closes on outside tap or Esc. */
function MeMenu({
  variant,
  person,
  displayName,
  subtitle,
  verified,
  paid,
  publicHref,
  onHelp,
}: {
  variant: Variant;
  person: Person;
  displayName: string;
  subtitle?: string | null;
  verified: boolean;
  paid: boolean;
  publicHref: string | null;
  onHelp: () => void;
}) {
  const [open, setOpen] = useState(false);
  const install = useInstall();
  const wrap = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close when the page changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const expert = variant === "expert";

  return (
    <div ref={wrap} className="relative flex h-full items-center">
      <button
        type="button"
        data-tour="me"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Your account"
        className="flex items-center gap-1 rounded-full p-1 hover:bg-canvas lg:h-full lg:w-20 lg:flex-col lg:justify-center lg:gap-0.5 lg:rounded-none lg:p-0 lg:hover:bg-transparent"
      >
        <Avatar name={person.full_name} email={person.email} src={person.avatar_url} size={32} className="lg:size-6!" />
        <span className="hidden items-center gap-0.5 text-xs font-medium text-subtle lg:flex">
          Me
          <svg viewBox="0 0 16 16" className={cn("size-3 transition-transform", open && "rotate-180")} aria-hidden="true">
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="animate-pop fixed inset-x-3 top-[calc(3.75rem+env(safe-area-inset-top))] z-40 origin-top-right overflow-hidden rounded-3xl border border-line bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-1 sm:w-80"
        >
          <div className="flex flex-col items-center px-5 pt-6 pb-4 text-center">
            <Avatar name={person.full_name} email={person.email} src={person.avatar_url} size={72} />
            <div className="mt-3 flex items-center gap-1">
              <p className="text-lg font-semibold text-ink">{displayName}</p>
              {verified && <VerifiedTick size={18} />}
            </div>
            <p className="max-w-full truncate text-sm text-muted">{subtitle || person.email}</p>
            {expert && paid && (
              <Link
                href="/expert/profile"
                role="menuitem"
                className="mt-4 flex h-10 w-full items-center justify-center rounded-full border border-line-strong text-[15px] font-semibold text-ink hover:bg-canvas"
              >
                View your profile
              </Link>
            )}
          </div>
          <div className="border-t border-line py-1.5">
            {publicHref && (
              <MenuLink href={publicHref} external icon={<EyeIcon className="size-5" />}>
                Public profile
              </MenuLink>
            )}
            {expert && paid && (
              <>
                <MenuLink href="/expert/receipt" icon={<ReceiptIcon className="size-5" />}>
                  Payment receipt
                </MenuLink>
                <MenuLink href="/expert/account" icon={<MenuIcon className="size-5" />}>
                  Account and settings
                </MenuLink>
              </>
            )}
            {!expert && paid && (
              <>
                <MenuLink href="/institution/profile" icon={<BuildingIcon className="size-5" />}>
                  Institution page
                </MenuLink>
              </>
            )}
            {!expert && (
              <MenuLink href="/institution/team" icon={<UsersIcon className="size-5" />}>
                Team
              </MenuLink>
            )}
            {(paid || !expert) && (
              <MenuLink href={expert ? "/expert/invite" : "/institution/invite"} icon={<InviteIcon />}>
                Invite people
              </MenuLink>
            )}
            {install.available && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  install.open();
                }}
                className="flex w-full items-center gap-3.5 px-5 py-3 text-left text-[15px] font-medium text-ink-2 hover:bg-canvas"
              >
                <DownloadIcon className="size-5 text-subtle" />
                Install the app
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onHelp();
              }}
              className="flex w-full items-center gap-3.5 px-5 py-3 text-left text-[15px] font-medium text-ink-2 hover:bg-canvas"
            >
              <HelpIcon className="size-5 text-subtle" />
              Help and tour
            </button>
          </div>
          <form action="/auth/signout" method="post" className="border-t border-line py-1.5">
            <button role="menuitem" className="flex w-full items-center gap-3.5 px-5 py-3 text-left text-[15px] font-medium text-ink-2 hover:bg-canvas">
              <LogoutIcon className="size-5 text-subtle" />
              Sign out
            </button>
          </form>
          <div className="flex justify-center gap-3 border-t border-line px-5 py-3 text-xs text-subtle">
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <span aria-hidden="true">·</span>
            <Link href="/refunds" className="hover:text-ink">Refunds</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function InviteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M18 8v6M15 11h6" />
    </svg>
  );
}

function MenuLink({ href, icon, children, external }: { href: string; icon: React.ReactNode; children: React.ReactNode; external?: boolean }) {
  return (
    <Link
      href={href}
      role="menuitem"
      target={external ? "_blank" : undefined}
      className="flex items-center gap-3.5 px-5 py-3 text-[15px] font-medium text-ink-2 hover:bg-canvas"
    >
      <span className="text-subtle">{icon}</span>
      {children}
    </Link>
  );
}
