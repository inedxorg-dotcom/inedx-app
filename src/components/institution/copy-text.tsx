"use client";

import { useState } from "react";

export function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed text-ink-2">{text}</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            /* clipboard blocked: the text is visible to copy by hand */
          }
        }}
        className="h-10 w-fit rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas"
        aria-live="polite"
      >
        {copied ? "Copied ✓" : label}
      </button>
    </div>
  );
}
