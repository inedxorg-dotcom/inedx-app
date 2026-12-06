import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildAlert, fingerprint, reportError } from "@/lib/alerts";

const calls: { headers: Record<string, string>; body: { to: string[]; subject: string } }[] = [];

beforeEach(() => {
  calls.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (_u: string, init: { headers: Record<string, string>; body: string }) => {
    calls.push({ headers: init.headers, body: JSON.parse(init.body) });
    return { ok: true };
  });
  process.env.RESEND_API_KEY = "k";
  process.env.VERCEL_ENV = "production";
});
afterEach(() => {
  delete process.env.VERCEL_ENV;
  vi.restoreAllMocks();
});

describe("error alerts", () => {
  it("emails the InEdX inbox with where and what", async () => {
    await reportError({ where: "Payment webhook", error: new Error("db down"), details: { Order: "order_1" } });
    expect(calls).toHaveLength(1);
    expect(calls[0].body.to).toEqual(["inedx.org@gmail.com"]);
    expect(calls[0].body.subject).toContain("Payment webhook");
  });

  it("gives the same problem the same key within an hour, so it's emailed once", () => {
    const t = new Date("2026-12-06T10:05:00Z");
    const a = buildAlert({ where: "X", error: new Error("boom") }, t);
    const b = buildAlert({ where: "X", error: new Error("boom") }, new Date("2026-12-06T10:50:00Z"));
    const c = buildAlert({ where: "X", error: new Error("other") }, t);
    expect(a.key).toBe(b.key);
    expect(a.key).not.toBe(c.key);
    expect(fingerprint("a")).toBe(fingerprint("a"));
  });

  it("ignores redirects and 404s, which aren't bugs", async () => {
    await reportError({ where: "Page", error: Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/login;307;" }) });
    expect(calls).toHaveLength(0);
  });

  it("never emails from previews or local development", async () => {
    process.env.VERCEL_ENV = "preview";
    await reportError({ where: "Page", error: new Error("x") });
    expect(calls).toHaveLength(0);
  });

  it("escapes error text in the email", () => {
    const a = buildAlert({ where: "P", error: new Error("<img src=x onerror=alert(1)>") });
    expect(a.html).not.toContain("<img src=x");
  });

  it("never throws, even if sending fails", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("network");
    });
    await expect(reportError({ where: "P", error: "x" })).resolves.toBeUndefined();
  });
});
