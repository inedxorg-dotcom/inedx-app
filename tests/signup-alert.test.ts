import { beforeEach, describe, expect, it, vi } from "vitest";

const sent = vi.hoisted(() => ({ list: [] as { to: string; subject: string; html: string; idempotencyKey?: string }[] }));
const db = vi.hoisted(() => ({
  person: { email: "priya@example.com", full_name: "Priya Sharma", created_at: "2026-12-09T10:00:00Z" },
  member: {
    designation: "Placement Officer",
    phone: "+91 98450 00000",
    member_role: "owner",
    approved: true,
    institution: { name: "Christ University", city: "Bengaluru", status: "pending" },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email", () => ({ sendEmail: async (m: (typeof sent.list)[number]) => void sent.list.push(m) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: table === "profiles" ? db.person : db.member }) }),
      }),
    }),
  }),
}));

const { sendSignupAlert, signupAlertEmails } = await import("@/lib/notify");

beforeEach(() => {
  sent.list = [];
  delete process.env.SIGNUP_ALERT_EMAILS;
  delete process.env.ADMIN_HOST;
});

describe("sign-up alerts", () => {
  it("go to Raman by default, or to the list in SIGNUP_ALERT_EMAILS", () => {
    expect(signupAlertEmails()).toEqual(["ramanpushkar@gmail.com"]);
    process.env.SIGNUP_ALERT_EMAILS = "a@x.com, b@x.com";
    expect(signupAlertEmails()).toEqual(["a@x.com", "b@x.com"]);
  });

  it("tell Raman about a new expert, once per person", async () => {
    await sendSignupAlert("user-1", "expert");
    expect(sent.list).toHaveLength(1);
    expect(sent.list[0].to).toBe("ramanpushkar@gmail.com");
    expect(sent.list[0].subject).toBe("New expert: Priya Sharma");
    expect(sent.list[0].html).toContain("priya@example.com");
    expect(sent.list[0].idempotencyKey).toBe("signup-expert-user-1-ramanpushkar@gmail.com");
    expect(sent.list[0].html).toContain("https://inedx.org/admin/experts?filter=all");
  });

  it("tell Raman about a new institution with its details", async () => {
    await sendSignupAlert("user-2", "institution");
    expect(sent.list[0].subject).toBe("New institution sign-up: Christ University");
    expect(sent.list[0].html).toContain("Placement Officer");
    expect(sent.list[0].html).toContain("Bengaluru");
    expect(sent.list[0].html).toContain("waiting for review");
  });
});
