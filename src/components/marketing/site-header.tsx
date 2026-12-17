"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { InstallButton } from "@/components/app/install";

const NAV = [
  { href: "/#experts", label: "For experts" },
  { href: "/#institutions", label: "For institutions" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300",
        open ? "border-line bg-white" : scrolled ? "border-line/70 bg-white/80 shadow-[0_6px_24px_-16px_rgb(16_24_40/0.25)] backdrop-blur-xl backdrop-saturate-150" : "border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-6">
        <Link href="/" aria-label="InEdX home" className="shrink-0">
          <Logo height={26} />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-3.5 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <InstallButton className="mr-1" />
          {signedIn ? (
            <Link href="/home" className="h-10 rounded-full bg-brand px-4 text-[15px] font-semibold leading-10 text-white hover:bg-brand-hover">
              Go to your account
            </Link>
          ) : (
            <>
              <Link href="/login" className="h-10 rounded-full px-4 text-[15px] font-semibold leading-10 text-ink hover:bg-canvas">
                Sign in
              </Link>
              <Link href="/signup?as=expert" className="h-10 rounded-full bg-brand px-4 text-[15px] font-semibold leading-10 text-white shadow-sm hover:bg-brand-hover">
                Join as an expert
              </Link>
            </>
          )}
        </div>

        <div className="-mr-2 flex items-center gap-1 lg:hidden">
        <InstallButton iconOnly label="Get the app" />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="flex size-11 items-center justify-center rounded-lg text-ink hover:bg-canvas"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="menu-origin fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col overflow-y-auto bg-white px-5 pt-2 pb-8 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {NAV.map((n, i) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="menu-item border-b border-line py-4 text-lg font-semibold text-ink"
                style={{ animationDelay: `${120 + i * 45}ms` }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="menu-item mt-auto flex flex-col gap-3 pt-8" style={{ animationDelay: "360ms" }}>
            <InstallButton label="Get the InEdX app" className="h-12 justify-center rounded-full text-base" />
            {signedIn ? (
              <Link href="/home" className="h-12 rounded-full bg-brand text-center text-base font-semibold leading-[48px] text-white">
                Go to your account
              </Link>
            ) : (
              <>
                <Link href="/signup?as=expert" className="h-12 rounded-full bg-brand text-center text-base font-semibold leading-[48px] text-white">
                  Join as an expert
                </Link>
                <Link href="/signup?as=institution" className="h-12 rounded-full border border-line-strong text-center text-base font-semibold leading-[46px] text-ink">
                  Register your institution
                </Link>
                <Link href="/login" className="py-2 text-center text-[15px] font-semibold text-brand">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
