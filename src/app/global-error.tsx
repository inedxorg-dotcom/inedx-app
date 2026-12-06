"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/client/report-error";

/** Last-resort screen if the whole app layout fails. Plain styles: the app's CSS may not have loaded. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error), [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, Segoe UI, Roboto, Arial, sans-serif", color: "#101828", background: "#fff" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div role="alert" style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 24, margin: "0 0 12px" }}>Something went wrong</h1>
            <p style={{ fontSize: 15, color: "#667085", lineHeight: 1.5, margin: "0 0 20px" }}>
              Sorry, InEdX didn&apos;t load properly. Our team has been told automatically. Please try again.
            </p>
            <button
              onClick={reset}
              style={{ height: 44, padding: "0 20px", borderRadius: 999, border: 0, background: "#203fbe", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
