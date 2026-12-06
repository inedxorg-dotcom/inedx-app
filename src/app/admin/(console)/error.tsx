"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/client/report-error";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <div role="alert" className="flex max-w-xl flex-col gap-3 rounded-card border border-danger/20 bg-danger-soft p-6">
      <h2 className="text-lg font-semibold text-ink">That action didn&apos;t go through</h2>
      <p className="text-sm text-ink-2">{error.message || "Something went wrong."}</p>
      <button
        onClick={reset}
        className="h-10 w-fit rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover"
      >
        Try again
      </button>
    </div>
  );
}
