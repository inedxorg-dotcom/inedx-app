"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Link from "next/link";
import { Dialog } from "@/components/ui/dialog";
import { Confetti } from "@/components/ui/confetti";

/** App-wide actions any screen can call: confirm a save, start the tour, open help. */
type AppUI = {
  saved: (opts?: { title?: string; message?: string; celebrate?: boolean }) => void;
  startTour: () => void;
  openHelp: () => void;
};

const Ctx = createContext<AppUI | null>(null);

export function useAppUI(): AppUI {
  const ui = useContext(Ctx);
  // Outside the app shell (should not happen): harmless no-ops.
  return ui ?? { saved: () => {}, startTour: () => {}, openHelp: () => {} };
}

export function AppUIProvider({
  publicHref,
  startTour,
  openHelp,
  children,
}: {
  publicHref: string | null;
  startTour: () => void;
  openHelp: () => void;
  children: React.ReactNode;
}) {
  const [msg, setMsg] = useState<{ title: string; message: string; celebrate?: boolean } | null>(null);

  const saved = useCallback((opts?: { title?: string; message?: string; celebrate?: boolean }) => {
    setMsg({
      celebrate: opts?.celebrate,
      title: opts?.title ?? "Changes saved",
      message: opts?.message ?? "Your profile is up to date.",
    });
  }, []);

  const value = useMemo(() => ({ saved, startTour, openHelp }), [saved, startTour, openHelp]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={msg !== null} onClose={() => setMsg(null)} label={msg?.title ?? "Saved"}>
        <div role="status" className="relative flex flex-col items-center px-6 pt-8 pb-6 text-center">
          {msg?.celebrate && <Confetti />}
          <span className="flex size-16 items-center justify-center rounded-full bg-success-soft">
            <svg viewBox="0 0 24 24" className="size-9 text-success" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="animate-check" d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
          <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink">{msg?.title}</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{msg?.message}</p>
        </div>
        <div className="flex flex-col gap-2 px-6 pb-6">
          <button
            type="button"
            autoFocus
            onClick={() => setMsg(null)}
            className="h-11 rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover active:scale-[0.99]"
          >
            Done
          </button>
          {publicHref && (
            <Link
              href={publicHref}
              target="_blank"
              onClick={() => setMsg(null)}
              className="flex h-11 items-center justify-center rounded-full text-[15px] font-semibold text-brand hover:bg-brand-soft"
            >
              See how institutions see it
            </Link>
          )}
        </div>
      </Dialog>
    </Ctx.Provider>
  );
}
