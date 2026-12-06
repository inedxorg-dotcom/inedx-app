"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

export type TourStep = {
  /** Matches an element with data-tour="…". Leave out for a centred card. */
  target?: string;
  title: string;
  body: string;
};

type Rect = { top: number; left: number; width: number; height: number };

/** First visible element with this data-tour name (the same name is used on phone and desktop navigation). */
function findTarget(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

function isFixed(el: HTMLElement) {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const p = getComputedStyle(n).position;
    if (p === "fixed" || p === "sticky") return true;
  }
  return false;
}

const PAD = 6;
const CARD_W = 340;

/** Spotlight tour: dims the screen, highlights one thing at a time, and explains it. */
export function Tour({ steps, open, onClose }: { steps: TourStep[]; open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const step = steps[i];

  const measure = useCallback(() => {
    setVp({ w: window.innerWidth, h: window.innerHeight });
    const el = step?.target ? findTarget(step.target) : null;
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  // Reset to the first step whenever the tour opens.
  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const el = step?.target ? findTarget(step.target) : null;
    if (el && !isFixed(el)) {
      const r = el.getBoundingClientRect();
      if (r.top < 72 || r.bottom > window.innerHeight - 96) el.scrollIntoView({ block: "center" });
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, steps.length]);

  if (!open || !step || vp.w === 0) return null;

  const last = i === steps.length - 1;
  const cardW = Math.min(CARD_W, vp.w - 24);

  // Place the card below the highlight if there's room, otherwise above; centred if there's no target.
  let cardStyle: React.CSSProperties;
  if (rect) {
    const below = rect.top + rect.height + 12;
    const roomBelow = vp.h - below;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - cardW / 2), vp.w - cardW - 12);
    cardStyle =
      roomBelow > 220
        ? { top: below, left, width: cardW }
        : { bottom: vp.h - rect.top + 12, left, width: cardW };
  } else {
    cardStyle = { top: "50%", left: "50%", width: cardW, transform: "translate(-50%, -50%)" };
  }

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Quick tour">
      {/* the dimmed screen with a hole around the highlighted element */}
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-2xl ring-2 ring-white transition-all duration-300 ease-out"
          style={{ ...rect, boxShadow: "0 0 0 9999px rgb(16 24 40 / 0.62)" }}
        />
      ) : (
        <div className="animate-fade absolute inset-0 bg-[rgb(16_24_40/0.62)]" />
      )}
      {/* block taps on the page underneath */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

      <div key={i} className="animate-pop absolute rounded-2xl bg-white p-5 shadow-2xl" style={cardStyle}>
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">
          {i + 1} of {steps.length}
        </p>
        <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">{step.title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{step.body}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {steps.map((_, n) => (
              <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-brand" : "w-1.5 bg-line-strong"}`} />
            ))}
          </div>
          {!last && (
            <button type="button" onClick={onClose} className="h-10 rounded-full px-3 text-sm font-semibold text-muted hover:bg-canvas">
              Skip
            </button>
          )}
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className="h-10 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-canvas">
              Back
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => (last ? onClose() : setI(i + 1))}
            className="h-10 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            {last ? "Got it" : i === 0 ? "Show me" : "Next"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
