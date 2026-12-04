import { describe, expect, it } from "vitest";
import { dateRange } from "@/lib/dates";
import { formatMonth } from "@/lib/expert-constants";

describe("formatMonth", () => {
  it("formats a month", () => expect(formatMonth("2023-08-01")).toBe("Aug 2023"));
  it("is null for missing dates", () => expect(formatMonth(null)).toBeNull());
});

describe("dateRange", () => {
  it("shows start – end", () => expect(dateRange("2019-03-01", "2023-01-01", false)).toBe("Mar 2019 – Jan 2023"));
  it("shows start – Present for a current role", () => expect(dateRange("2019-03-01", null, true)).toBe("Mar 2019 – Present"));
  it("never leaves a dangling dash when the start is missing", () => {
    expect(dateRange(null, null, true)).toBe("Current role");
    expect(dateRange(null, "2020-05-01", false)).toBe("May 2020");
  });
  it("shows only the start when there is no end and it is not current", () =>
    expect(dateRange("2019-03-01", null, false)).toBe("Mar 2019"));
  it("is null when nothing is known", () => expect(dateRange(null, null, false)).toBeNull());
});
