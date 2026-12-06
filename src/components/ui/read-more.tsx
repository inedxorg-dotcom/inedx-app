"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** Long text folded to a few lines, with "…see more" like LinkedIn. */
export function ReadMore({ text, lines = 4, className }: { text: string; lines?: 3 | 4 | 5 | 6; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > el.clientHeight + 2);
  }, [text]);
  const clamp = { 3: "line-clamp-3", 4: "line-clamp-4", 5: "line-clamp-5", 6: "line-clamp-6" }[lines];
  return (
    <div>
      <p ref={ref} className={cn("whitespace-pre-line", !open && clamp, className)}>
        {text}
      </p>
      {long && !open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1 text-[15px] font-semibold text-ink-2 hover:text-brand">
          …see more
        </button>
      )}
    </div>
  );
}
