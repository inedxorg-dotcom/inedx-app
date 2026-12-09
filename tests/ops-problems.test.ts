import { beforeEach, describe, expect, it, vi } from "vitest";

const rows = vi.hoisted(() => ({
  data: [
    {
      created_at: "2026-12-09T10:00:00Z",
      target_type: "Resume reading (AI) failed",
      details: { message: "Gemini 503 for a@b.com", Expert: "a@b.com", File: "u/resume.pdf", "Size (KB)": "341", "User id": "x" },
    },
  ],
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "gte", "order"]) chain[m] = () => chain;
  chain.limit = async () => ({ data: rows.data, error: null });
  return { createAdminClient: () => ({ from: () => chain }) };
});

import { GET } from "@/app/api/ops/problems/route";

const TOKEN = "t".repeat(40);
const req = (auth?: string) => new Request("http://x/api/ops/problems?hours=14", { headers: auth ? { authorization: auth } : {} });

beforeEach(() => {
  process.env.OPS_TOKEN = TOKEN;
});

describe("GET /api/ops/problems", () => {
  it("refuses without the token", async () => {
    expect((await GET(req())).status).toBe(401);
    expect((await GET(req("Bearer wrong"))).status).toBe(401);
  });
  it("refuses when no token is configured", async () => {
    delete process.env.OPS_TOKEN;
    expect((await GET(req(`Bearer ${TOKEN}`))).status).toBe(401);
  });
  it("returns problems with personal details removed", async () => {
    const res = await GET(req(`Bearer ${TOKEN}`));
    const body = await res.json();
    expect(body.count).toBe(1);
    const p = body.problems[0];
    expect(p.where).toBe("Resume reading (AI) failed");
    expect(p.message).toBe("Gemini 503 for [email]");
    expect(p["Size (KB)"]).toBe("341");
    expect(JSON.stringify(body)).not.toContain("a@b.com");
    expect(p.Expert).toBeUndefined();
    expect(p.File).toBeUndefined();
    expect(p["User id"]).toBeUndefined();
  });
});
