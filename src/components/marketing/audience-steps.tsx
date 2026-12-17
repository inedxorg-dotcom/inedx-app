"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

/*
 * "How it works" for both audiences. A pill glides (with a small squash) between
 * the two tabs. Both step lists are in the HTML, so search engines read both.
 */

export type StepSet = { id: string; label: string; steps: [string, string][] };

export function AudienceSteps({ sets }: { sets: StepSet[] }) {
  const [active, setActive] = useState(0);
  const [squash, setSquash] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (i: number) => {
    if (i === active) return;
    setActive(i);
    setSquash((n) => n + 1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : sets.length - 1)) % sets.length;
    pick(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="flex flex-col items-center">
      <div role="tablist" aria-label="Choose who you are" onKeyDown={onKey} className="relative grid rounded-full bg-white p-1.5 shadow-[0_10px_30px_-12px_rgb(16_24_40/0.25)] ring-1 ring-line" style={{ gridTemplateColumns: `repeat(${sets.length}, minmax(0, 1fr))` }}>
        <span
          aria-hidden="true"
          className="pill-glide absolute top-1.5 bottom-1.5 left-1.5"
          style={{ width: `calc((100% - 12px) / ${sets.length})`, transform: `translateX(${active * 100}%)` }}
        >
          <span key={squash} className={cn("block size-full rounded-full bg-navy shadow-[0_8px_20px_-8px_rgb(11_31_102/0.7)]", squash > 0 && "pill-squash")} />
        </span>
        {sets.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${s.id}`}
            aria-selected={active === i}
            aria-controls={`panel-${s.id}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => pick(i)}
            className={cn(
              "relative z-10 h-11 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap transition-colors duration-300 sm:px-7",
              active === i ? "text-white" : "text-ink-2 hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {sets.map((s, i) => (
        <div key={s.id} role="tabpanel" id={`panel-${s.id}`} aria-labelledby={`tab-${s.id}`} hidden={active !== i} className="w-full">
          <ol className="relative mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
            {/* the line joining the three steps */}
            <span aria-hidden="true" className="absolute top-[52px] right-[16%] left-[16%] hidden h-px bg-[linear-gradient(90deg,transparent,var(--color-line-strong)_15%,var(--color-line-strong)_85%,transparent)] md:block" />
            {s.steps.map(([t, b], n) => (
              <li key={t} className="step-in surface relative flex flex-col items-start gap-3 p-6 md:items-center md:text-center" style={{ animationDelay: `${n * 90}ms` }}>
                <span className="relative flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--color-brand),var(--color-navy))] text-lg font-extrabold text-white shadow-[0_10px_24px_-10px_rgb(32_63_190/0.8)]">
                  {n + 1}
                </span>
                <h3 className="text-lg font-bold tracking-tight text-ink">{t}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
