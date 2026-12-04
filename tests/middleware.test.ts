import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const auth = vi.hoisted(() => ({ signedIn: false }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getClaims: async () => ({ data: auth.signedIn ? { claims: { sub: "user-1" } } : null }) },
  }),
}));

import { middleware } from "@/middleware";

const req = (path: string, host = "inedx.org") => new NextRequest(`https://${host}${path}`, { headers: { host } });

beforeEach(() => {
  auth.signedIn = false;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  delete process.env.ADMIN_HOST;
});

describe("sign-in protection", () => {
  it.each(["/expert", "/expert/profile", "/institution", "/onboarding"])("sends signed-out visitors from %s to /login", async (p) => {
    const res = await middleware(req(p));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://inedx.org/login");
  });
  it("sends signed-out visitors from the admin console to the admin login", async () => {
    const res = await middleware(req("/admin/experts"));
    expect(res.headers.get("location")).toBe("https://inedx.org/admin/login");
  });
  it.each(["/", "/signup", "/terms", "/e/someone", "/admin/login"])("lets everyone open %s", async (p) => {
    expect((await middleware(req(p))).headers.get("location")).toBeNull();
  });
  it("lets signed-in users into their app", async () => {
    auth.signedIn = true;
    expect((await middleware(req("/expert"))).headers.get("location")).toBeNull();
  });
});

describe("admin domain", () => {
  beforeEach(() => (process.env.ADMIN_HOST = "admin.inedx.org"));
  it("hides the admin console on the public domain", async () => {
    expect((await middleware(req("/admin"))).status).toBe(404);
  });
  it("serves the admin console on the admin domain", async () => {
    auth.signedIn = true;
    const res = await middleware(req("/", "admin.inedx.org"));
    expect(res.headers.get("x-middleware-rewrite")).toBe("https://admin.inedx.org/admin");
  });
});
