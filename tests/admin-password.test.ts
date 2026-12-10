import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
const { passwordProblem } = await import("@/app/admin/(console)/account/change-password-form");

describe("admin password rules", () => {
  it("accepts a strong password typed twice", () => {
    expect(passwordProblem("Raman2026secure", "Raman2026secure")).toBeNull();
  });
  it("refuses short, letters-only, numbers-only or mismatched passwords", () => {
    expect(passwordProblem("Ab1", "Ab1")).toMatch(/10 characters/);
    expect(passwordProblem("onlyletterslong", "onlyletterslong")).toMatch(/letters and numbers/);
    expect(passwordProblem("1234567890123", "1234567890123")).toMatch(/letters and numbers/);
    expect(passwordProblem("Raman2026secure", "Raman2026secur")).toMatch(/don't match/);
  });
});
