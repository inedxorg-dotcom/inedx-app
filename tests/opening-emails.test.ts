import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny fake database: one opening, N experts, and the log of who was emailed.
const db = {
  opening: { id: "op-1", title: "Corporate Trainers, Bengaluru", body: "Classroom training.\nWhatsApp: +91 90000 00000", status: "open" },
  experts: [] as { membership_status: string; profile: { id: string; email: string | null; full_name: string | null } }[],
  emailed: [] as string[],
  updates: [] as Record<string, unknown>[],
};

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from(table: string) {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({ data: table === "openings" ? db.opening : table === "opening_contacts" ? { email: "hr@acme.edu", phone: "+91 98765 43210" } : null }),
        update: (patch: Record<string, unknown>) => {
          db.updates.push(patch);
          return { eq: async () => ({ error: null }) };
        },
        upsert: async (rows: { profile_id: string }[]) => {
          for (const r of rows) if (!db.emailed.includes(r.profile_id)) db.emailed.push(r.profile_id);
          return { error: null };
        },
        then(resolve: (v: unknown) => void) {
          if (table === "expert_profiles") resolve({ data: db.experts });
          else if (table === "opening_emails") resolve({ data: db.emailed.map((profile_id) => ({ profile_id })) });
          else resolve({ data: null });
        },
      };
      return q;
    },
  }),
}));

const { openingEmail, sendOpeningEmails } = await import("@/lib/openings");

const delivered: string[] = [];
let quotaAfterCalls = Infinity;
let calls = 0;

beforeEach(() => {
  delivered.length = 0;
  db.emailed = [];
  db.updates = [];
  calls = 0;
  quotaAfterCalls = Infinity;
  db.experts = Array.from({ length: 230 }, (_, i) => ({
    membership_status: i % 2 ? "active" : "pending_payment",
    profile: { id: `p-${String(i).padStart(3, "0")}`, email: i === 7 ? null : `e${i}@x.com`, full_name: `Expert ${i}` },
  }));
  process.env.RESEND_API_KEY = "test";
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    expect(url).toBe("https://api.resend.com/emails/batch");
    calls += 1;
    if (calls > quotaAfterCalls) return { ok: false, status: 429, text: async () => '{"name":"daily_quota_exceeded"}' };
    const batch = JSON.parse(init.body) as { to: string[] }[];
    expect(batch.length).toBeLessThanOrEqual(100);
    batch.forEach((m) => delivered.push(m.to[0]));
    return { ok: true, status: 200, text: async () => "" };
  });
});

describe("opening emails", () => {
  it("emails every paid expert with an email address, in batches of 100, never unpaid ones", async () => {
    await sendOpeningEmails("op-1");
    expect(calls).toBe(2);
    expect(delivered.length).toBe(114);
    expect(new Set(delivered).size).toBe(114);
    expect(delivered.every((e) => Number(e.slice(1).split("@")[0]) % 2 === 1)).toBe(true); // odd = paid in this fake data
    expect(db.updates.at(-1)).toMatchObject({ email_sent: 114 });
  });

  it("stops at the daily limit, then 'Send remaining' carries on without repeats", async () => {
    quotaAfterCalls = 1;
    await sendOpeningEmails("op-1");
    expect(delivered.length).toBe(100);
    expect(db.updates.at(-1)).toMatchObject({ email_sent: 100 });
    expect(String(db.updates.at(-1)?.email_note)).toContain("limit");

    quotaAfterCalls = Infinity;
    await sendOpeningEmails("op-1");
    expect(delivered.length).toBe(114);
    expect(new Set(delivered).size).toBe(114);
  });

  it("sends nothing for a closed opening", async () => {
    db.opening.status = "closed";
    await sendOpeningEmails("op-1");
    db.opening.status = "open";
    expect(calls).toBe(0);
  });

  it("keeps the requirement's line breaks and escapes what was typed", () => {
    const paid = openingEmail({ id: "op-1", title: "Trainers <b>", body: "Line 1\nLine 2 <script>" }, { full_name: "Priya S", paid: true });
    expect(paid.subject).toBe("New opening: Trainers <b>");
    expect(paid.html).toContain("Hi Priya");
    expect(paid.html).toContain("white-space:pre-line");
    expect(paid.html).not.toContain("<script>");
    expect(paid.html).toContain("https://inedx.org/expert/openings/op-1");
    expect(paid.text).toContain("not responsible for payments");
    expect(paid.text).not.toContain("interested");
    const unpaid = openingEmail({ id: "op-1", title: "T", body: "Body text" }, { full_name: null, paid: false }, { email: "hr@acme.edu", phone: "+91 98765 43210" });
    expect(unpaid.text).toContain("activate your InEdX expert membership");
    expect(unpaid.html).not.toContain("hr@acme.edu");
  });

  it("puts the contact email and phone in the email", async () => {
    let html = "";
    vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
      html ||= (JSON.parse(init.body) as { html: string }[])[0].html;
      return { ok: true, status: 200, text: async () => "" };
    });
    await sendOpeningEmails("op-1");
    expect(html).toContain("hr@acme.edu");
    expect(html).toContain("+91 98765 43210");
    expect(html).toContain("connecting platform");
  });
});
