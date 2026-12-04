"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "inedx-cookie-notice";

/**
 * InEdX uses only essential cookies (sign-in and security), so no consent choice is
 * needed, but we tell people clearly and link to the Cookie Policy.
 */
export function CookieNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== "ok");
    } catch {
      setShow(false);
    }
  }, []);

  if (!show) return null;

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-card border border-line bg-white p-4 shadow-[0_12px_32px_rgb(16_24_40/0.14)] sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
    >
      <p className="text-sm leading-relaxed text-ink-2">
        We use only essential cookies to keep you signed in and secure. No advertising or tracking cookies.{" "}
        <Link href="/cookies" className="font-semibold text-brand hover:underline">
          Cookie Policy
        </Link>
      </p>
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "ok");
          } catch {}
          setShow(false);
        }}
        className="h-10 shrink-0 rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:bg-brand"
      >
        Got it
      </button>
    </div>
  );
}
