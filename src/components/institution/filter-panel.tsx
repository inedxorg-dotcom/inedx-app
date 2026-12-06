"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/** Filters: always visible on desktop; behind a "Filters" button on phones. Rendered once, so values submit once. */
export function FilterPanel({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-line bg-white lg:sticky lg:top-24">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-between px-4 text-[15px] font-semibold text-ink lg:hidden"
      >
        <span>
          Filters
          {activeCount > 0 && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeCount}</span>}
        </span>
        <svg viewBox="0 0 16 16" className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <div className={cn("flex-col gap-4 border-t border-line p-4 lg:flex lg:border-0 lg:p-5", open ? "flex" : "hidden")}>
        <p className="hidden font-semibold text-ink lg:block">Filters</p>
        {children}
      </div>
    </div>
  );
}
