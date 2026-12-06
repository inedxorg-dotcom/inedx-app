import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));

const { welcomeEmail } = await import("@/lib/email");

describe("welcome email", () => {
  const base = { amountInr: 299, receiptNo: "INX-2026-000012", paymentId: "pay_ABC123", paidAt: new Date("2026-12-06T08:00:00Z") };

  it("greets by first name and shows the payment details", () => {
    const e = welcomeEmail({ ...base, name: "Priya Sharma" });
    expect(e.subject).toContain("Welcome to InEdX");
    expect(e.html).toContain("Welcome to InEdX, Priya");
    expect(e.html).toContain("₹299");
    expect(e.html).toContain("INX-2026-000012");
    expect(e.html).toContain("pay_ABC123");
    expect(e.text).toContain("6 December 2026");
  });

  it("works without a name", () => {
    const e = welcomeEmail({ ...base, name: null });
    expect(e.html).toContain(">Welcome to InEdX<");
  });

  it("escapes names so they can't inject HTML", () => {
    const e = welcomeEmail({ ...base, name: "<script>x</script>" });
    expect(e.html).not.toContain("<script>");
  });

  it("makes no lifetime or renewal promises", () => {
    const e = welcomeEmail({ ...base, name: "A" });
    expect(e.html.toLowerCase()).not.toMatch(/lifetime|one-time|one time|renewal/);
  });
});
