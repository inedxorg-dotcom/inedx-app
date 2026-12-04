"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { ShareIcon } from "@/components/app/icons";

/** Opens the phone's share sheet; on desktop copies the link instead. */
export function ShareProfileButton({
  path,
  name,
  className,
  label = "Share profile",
}: {
  path: string;
  name: string;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        if (coarse && navigator.share) {
          try {
            await navigator.share({ title: `${name} on InEdX`, url });
            return;
          } catch {
            /* closed the share sheet */
            return;
          }
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.98]",
        className,
      )}
    >
      <ShareIcon className="size-[18px]" />
      {copied ? "Link copied" : label}
    </button>
  );
}
