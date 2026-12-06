"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { reportClientError } from "@/lib/client/report-error";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error), [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-canvas px-5 py-16">
      <div role="alert" className="flex max-w-md flex-col items-start gap-4">
        <Logo height={26} />
        <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="text-[15px] text-muted">
          Sorry, this page didn&apos;t load properly. Our team has been told automatically. Please try again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={reset}
            className="h-11 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Try again
          </button>
          <Link
            href="/"
            className="h-11 rounded-full border border-line px-5 text-[15px] font-semibold leading-[42px] text-ink hover:bg-black/[0.03]"
          >
            Go to InEdX
          </Link>
        </div>
        {error.digest && <p className="text-xs text-muted">Error id: {error.digest}</p>}
      </div>
    </main>
  );
}
