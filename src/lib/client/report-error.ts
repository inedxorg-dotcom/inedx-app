"use client";

const reported = new Set<string>();

/** Tell the team about an error shown on screen. Once per error per page load. */
export function reportClientError(error: Error & { digest?: string }) {
  const id = `${error.digest ?? ""}|${error.message}`;
  if (reported.has(id)) return;
  reported.add(id);
  try {
    void fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: String(error.message || "Unknown error").slice(0, 1000),
        digest: error.digest,
        path: location.pathname,
        stack: error.stack?.slice(0, 4000),
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never let reporting break the page
  }
}
