"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** A button that asks "Are you sure?" before running a server action. */
export function ConfirmButton({
  action,
  fields,
  label,
  confirm,
  body,
  danger = false,
  redirectTo,
  className,
}: {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string>;
  label: string;
  confirm: string;
  body?: string;
  danger?: boolean;
  /** Page to open after it succeeds (e.g. when the current page no longer exists). */
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = () =>
    start(async () => {
      setError(null);
      const fd = new FormData();
      Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
      try {
        await action(fd);
        setOpen(false);
        if (redirectTo) router.replace(redirectTo);
      } catch {
        setError("That didn't work. Please try again.");
      }
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 shrink-0 items-center justify-center rounded-full border px-5 text-[15px] font-semibold",
          danger ? "border-line-strong text-danger hover:bg-danger-soft" : "border-brand text-brand hover:bg-brand-soft",
          className,
        )}
      >
        {label}
      </button>
      <Dialog open={open} onClose={() => !pending && setOpen(false)} label={confirm}>
        <div className="px-6 pt-7 pb-2 text-center">
          <h2 className="text-lg font-semibold text-ink">{confirm}</h2>
          {body && <p className="mt-1.5 text-[15px] text-muted">{body}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        </div>
        <div className="flex flex-col gap-2 px-6 pt-3 pb-6">
          <button
            type="button"
            onClick={run}
            disabled={pending}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white disabled:opacity-70",
              danger ? "bg-danger hover:bg-danger/90" : "bg-brand hover:bg-brand-hover",
            )}
          >
            {pending && <Spinner />}
            {label}
          </button>
          <button type="button" autoFocus onClick={() => setOpen(false)} className="h-11 rounded-full text-[15px] font-semibold text-ink-2 hover:bg-canvas">
            Cancel
          </button>
        </div>
      </Dialog>
    </>
  );
}
