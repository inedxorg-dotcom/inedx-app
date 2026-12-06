import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));

const { simpleEmail } = await import("@/lib/notify");
const { formatDay, formatInr, timeAgo, DECLINE_REASONS } = await import("@/lib/request-constants");

describe("notification emails", () => {
  it("shows the facts and a button", () => {
    const e = simpleEmail({
      preheader: "x",
      title: "Christ University sent you a request",
      intro: "Hi Priya",
      rows: [["Topic", "AI in business"], ["Empty", null]],
      cta: { href: "/expert/requests/1", label: "View and reply" },
      reason: "Because.",
    });
    expect(e.html).toContain("AI in business");
    expect(e.html).not.toContain("Empty");
    expect(e.html).toContain("https://inedx.org/expert/requests/1");
    expect(e.text).toContain("View and reply: https://inedx.org/expert/requests/1");
  });

  it("escapes anything an institution or expert typed", () => {
    const e = simpleEmail({ preheader: "<b>", title: "<script>alert(1)</script>", intro: "a", quote: "<img src=x onerror=1>", reason: "r" });
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<img src=x");
  });
});

describe("request helpers", () => {
  it("formats rupees the Indian way", () => {
    expect(formatInr(150000)).toBe("₹1,50,000");
    expect(formatInr(null)).toBeNull();
  });
  it("formats dates without shifting the day", () => {
    expect(formatDay("2027-01-15")).toContain("15");
    expect(formatDay("2027-01-15")).toContain("Jan");
  });
  it("says how long ago", () => {
    const now = new Date("2026-12-06T12:00:00Z").getTime();
    expect(timeAgo("2026-12-06T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2026-12-06T09:00:00Z", now)).toBe("3 hr ago");
    expect(timeAgo("2026-12-04T12:00:00Z", now)).toBe("2 days ago");
  });
  it("decline reasons match the database", () => {
    expect(DECLINE_REASONS.map((d) => d.key)).toEqual(["dates", "topic", "fee", "location", "notice", "other"]);
  });
});
