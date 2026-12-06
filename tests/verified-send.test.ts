import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// A tiny fake database: one expert, plus whatever audit rows a test sets up.
const db = {
  person: { email: "e@x.com", full_name: "Priya S", role: "expert", is_verified: true } as Record<string, unknown> | null,
  auditRows: [] as { action: string; target_id: string }[],
};

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from(table: string) {
      const filters: Record<string, string> = {};
      const q = {
        select: () => q,
        eq(col: string, val: string) {
          filters[col] = val;
          return q;
        },
        maybeSingle: async () => ({ data: table === "profiles" ? db.person : { slug: "priya", is_public: true } }),
        insert: async (row: { action: string; target_id: string }) => {
          db.auditRows.push(row);
          return { error: null };
        },
        then(resolve: (v: unknown) => void) {
          const count = db.auditRows.filter((r) => r.action === filters.action && r.target_id === filters.target_id).length;
          resolve({ count });
        },
      };
      return q;
    },
  }),
}));

const sent: string[] = [];
let resendOk = true;

beforeEach(() => {
  sent.length = 0;
  resendOk = true;
  db.auditRows = [];
  db.person = { email: "e@x.com", full_name: "Priya S", role: "expert", is_verified: true };
  process.env.RESEND_API_KEY = "test";
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    if (resendOk) sent.push(JSON.parse(init.body).to[0]);
    return { ok: resendOk, status: resendOk ? 200 : 500, text: async () => "" };
  });
});

const { sendVerifiedEmail } = await import("@/lib/email");

describe("blue-tick email", () => {
  it("sends even if the tick was given and removed before (e.g. before this email existed)", async () => {
    db.auditRows.push(
      { action: "profile.verified", target_id: "p1" },
      { action: "profile.unverified", target_id: "p1" },
      { action: "profile.verified", target_id: "p1" },
    );
    await sendVerifiedEmail("p1");
    expect(sent).toEqual(["e@x.com"]);
  });

  it("is sent only once per expert", async () => {
    await sendVerifiedEmail("p1");
    await sendVerifiedEmail("p1");
    expect(sent).toHaveLength(1);
  });

  it("tries again next time if sending failed", async () => {
    resendOk = false;
    await sendVerifiedEmail("p1");
    resendOk = true;
    await sendVerifiedEmail("p1");
    expect(sent).toEqual(["e@x.com"]);
  });

  it("is not sent to someone without the tick, or who isn't an expert", async () => {
    db.person = { email: "e@x.com", full_name: "A", role: "expert", is_verified: false };
    await sendVerifiedEmail("p1");
    db.person = { email: "e@x.com", full_name: "A", role: "institution", is_verified: true };
    await sendVerifiedEmail("p1");
    expect(sent).toHaveLength(0);
  });
});
