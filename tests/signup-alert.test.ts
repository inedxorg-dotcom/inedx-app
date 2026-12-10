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
const pay = vi.hoisted(() => ({
  row: {
    profile_id: "user-1",
    amount_paise: 29900,
    receipt_no: "INX-2026-000027",
    razorpay_payment_id: "pay_ABC",
    paid_at: "2026-12-10T12:58:00Z",
    status: "paid",
    purpose: "expert_membership",
    created_at: "2026-12-10T12:57:00Z",
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => {
          const data = table === "profiles" ? db.person : table === "payments" ? pay.row : db.member;
          // Awaiting the query directly gives the paid-experts count.
          return { maybeSingle: async () => ({ data }), then: (ok: (v: unknown) => void) => ok({ count: 12 }) };
        },
      }),
    }),
  }),
}));

const { sendPaidAlert, sendSignupAlert, signupAlertEmails } = await import("@/lib/notify");

beforeEach(() => {
  sent.list = [];
  delete process.env.SIGNUP_ALERT_EMAILS;
  delete process.env.ADMIN_HOST;
});

describe("sign-up alerts", () => {
  it("go to Raman and Syed by default, or to the list in SIGNUP_ALERT_EMAILS", () => {
    expect(signupAlertEmails()).toEqual(["ramanpushkar@gmail.com", "ariartech@gmail.com"]);
    process.env.SIGNUP_ALERT_EMAILS = "a@x.com, b@x.com";
    expect(signupAlertEmails()).toEqual(["a@x.com", "b@x.com"]);
  });

  it("tell Raman about a new expert, once per person", async () => {
    await sendSignupAlert("user-1", "expert");
    expect(sent.list.map((m) => m.to)).toEqual(["ramanpushkar@gmail.com", "ariartech@gmail.com"]);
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

  it("say a new expert has not paid yet", async () => {
    await sendSignupAlert("user-1", "expert");
    expect(sent.list[0].html).toContain("Not paid yet");
  });

  it("tell Raman when an expert pays, with receipt and running total", async () => {
    await sendPaidAlert("order_1");
    expect(sent.list.map((m) => m.to)).toEqual(["ramanpushkar@gmail.com", "ariartech@gmail.com"]);
    expect(sent.list[0].subject).toBe("✅ Paid ₹299: Priya Sharma");
    expect(sent.list[0].html).toContain("INX-2026-000027");
    expect(sent.list[0].html).toContain("pay_ABC");
    expect(sent.list[0].html).toContain("12");
    expect(sent.list[0].idempotencyKey).toBe("paid-order_1-ramanpushkar@gmail.com");
  });

  it("stay quiet for an unpaid order", async () => {
    pay.row.status = "created";
    await sendPaidAlert("order_2");
    expect(sent.list).toHaveLength(0);
    pay.row.status = "paid";
  });
});
