"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Sheet, SheetBody } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";

/**
 * "Add to Home screen" for the whole site.
 * - Chrome / Edge / Samsung on Android and desktop fire `beforeinstallprompt`: we keep it and show our own button.
 * - iPhone and iPad have no install prompt: we show step-by-step instructions instead.
 * - Already installed (opened from the home screen): nothing is shown.
 */

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "desktop";

type Install = {
  /** False when already running as an installed app. */
  available: boolean;
  open: () => void;
};

const Ctx = createContext<Install>({ available: false, open: () => {} });
export const useInstall = () => useContext(Ctx);

const DISMISS_KEY = "inedx-install-dismissed";
const SNOOZE_DAYS = 14;

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || iPadOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function snoozed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Date.now() - at < SNOOZE_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

// Pages where the popup may appear on its own (the button works everywhere).
const POPUP_PATHS = (p: string) => p === "/" || p.startsWith("/expert") || p.startsWith("/institution");

export function InstallProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [platform, setPlatform] = useState<Platform>("desktop");
  const [installed, setInstalled] = useState(true); // assume installed until we know, so nothing flashes
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [banner, setBanner] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());
    const early = (window as Window & { __installPrompt?: PromptEvent }).__installPrompt;
    if (early) setPrompt(early);
    const onPrompt = (e: Event) => {
      e.preventDefault(); // we show our own button instead of the browser's mini bar
      setPrompt(e as PromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setBanner(false);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // The popup: a few seconds after arriving, only where it can actually help, and not over the tour.
  useEffect(() => {
    if (installed || banner || !POPUP_PATHS(pathname) || snoozed()) return;
    if (platform !== "ios" && !prompt) return; // nothing to offer yet on this browser
    const t = setInterval(() => {
      // Wait until the tour, any open dialog and the cookie notice are out of the way.
      if (document.querySelector('[aria-label="Quick tour"], [aria-label="Cookie notice"], dialog[open]')) return;
      setBanner(true);
      clearInterval(t);
    }, 6000);
    return () => clearInterval(t);
  }, [installed, banner, pathname, platform, prompt]);

  const dismiss = useCallback(() => {
    setBanner(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }, []);

  const open = useCallback(async () => {
    setBanner(false);
    // iPhone/iPad have no install prompt: always show the steps.
    if (prompt && platform !== "ios") {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      setPrompt(null); // a prompt can be used only once
      if (outcome === "dismissed") dismiss();
      return;
    }
    setGuide(true);
  }, [prompt, platform, dismiss]);

  const value = useMemo<Install>(() => ({ available: !installed, open }), [installed, open]);
  const aboveTabs = pathname.startsWith("/expert") && !pathname.startsWith("/expert/activate");

  return (
    <Ctx.Provider value={value}>
      {children}

      {banner && !installed && (
        <div
          role="dialog"
          aria-label="Install the InEdX app"
          className={cn(
            "animate-sheet fixed inset-x-3 z-50 mx-auto max-w-md rounded-3xl border border-line bg-white p-4 shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96",
            aboveTabs ? "bottom-[calc(72px+env(safe-area-inset-bottom))] lg:bottom-6" : "bottom-[calc(12px+env(safe-area-inset-bottom))]",
          )}
        >
          <div className="flex gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={52} height={52} className="size-13 shrink-0 rounded-2xl border border-line" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">Get the InEdX app</p>
              <p className="mt-0.5 text-sm leading-snug text-muted">
                Add InEdX to your home screen for the best experience. It opens full screen, one tap away.
              </p>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close"
              className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-canvas"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <div className="mt-3.5 flex justify-end gap-2">
            <button type="button" onClick={dismiss} className="h-10 rounded-full px-4 text-sm font-semibold text-ink-2 hover:bg-canvas">
              Not now
            </button>
            <button
              type="button"
              onClick={open}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
            >
              <DownloadIcon className="size-[18px]" />
              {platform === "ios" ? "Show me how" : "Install"}
            </button>
          </div>
        </div>
      )}

      <Sheet open={guide} onClose={() => setGuide(false)} title="Add InEdX to your home screen">
        <InstallGuide platform={platform} />
      </Sheet>
    </Ctx.Provider>
  );
}

function InstallGuide({ platform }: { platform: Platform }) {
  const steps: React.ReactNode[] =
    platform === "ios"
      ? [
          <>
            Tap the <strong>Share</strong> button <ShareGlyph /> in Safari&apos;s toolbar (at the bottom, or next to the address bar).
          </>,
          <>
            Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquareGlyph />.
          </>,
          <>
            Tap <strong>Add</strong>. InEdX appears on your home screen like any other app.
          </>,
        ]
      : platform === "android"
        ? [
            <>
              Tap the <strong>menu</strong> <DotsGlyph /> at the top right of your browser.
            </>,
            <>
              Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
            </>,
            <>
              Tap <strong>Install</strong>. InEdX appears on your home screen.
            </>,
          ]
        : [
            <>
              In Chrome or Edge, click the <strong>install</strong> icon at the right end of the address bar, or open the browser menu{" "}
              <DotsGlyph />.
            </>,
            <>
              Choose <strong>Install InEdX</strong> (in Chrome: <strong>Cast, save and share → Install page as app</strong>).
            </>,
            <>InEdX opens in its own window and appears with your other apps.</>,
          ];

  return (
    <SheetBody className="gap-6 pb-8">
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={64} height={64} className="size-16 rounded-[18px] border border-line shadow-sm" />
        <div>
          <p className="text-lg font-semibold text-ink">InEdX</p>
          <p className="text-sm text-muted">Opens full screen, one tap from your home screen.</p>
        </div>
      </div>
      {platform === "ios" && (
        <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-ink-2">
          On iPhone and iPad this works in <strong>Safari</strong>. If you&apos;re in another app&apos;s browser, open inedx.org in Safari first.
        </p>
      )}
      <ol className="flex flex-col gap-4">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
            <p className="pt-1 text-[15px] leading-relaxed text-ink-2">{s}</p>
          </li>
        ))}
      </ol>
    </SheetBody>
  );
}

/** Small "Get the app" pill for headers and menus. Hidden when already installed. */
export function InstallButton({ className, label = "Get the app", iconOnly = false }: { className?: string; label?: string; iconOnly?: boolean }) {
  const { available, open } = useInstall();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={open}
      aria-label={label}
      title={label}
      className={cn(
        iconOnly
          ? "flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line"
          : "inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink hover:bg-canvas",
        className,
      )}
    >
      <DownloadIcon className={iconOnly ? "size-6" : "size-4"} />
      {!iconOnly && label}
    </button>
  );
}

export function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}

const glyph = "mx-0.5 inline-block size-5 -translate-y-px align-middle text-brand";
function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Share icon">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 10H5v10h14V10h-1" />
    </svg>
  );
}
function PlusSquareGlyph() {
  return (
    <svg viewBox="0 0 24 24" className={glyph} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}
function DotsGlyph() {
  return (
    <svg viewBox="0 0 24 24" className={glyph} fill="currentColor" aria-label="Menu icon">
      <circle cx="12" cy="5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="19" r="1.8" />
    </svg>
  );
}
