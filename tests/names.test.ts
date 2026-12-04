import { describe, expect, it } from "vitest";
import { displayName, firstName, greeting } from "@/lib/names";

describe("displayName", () => {
  it("fixes ALL CAPS names", () => expect(displayName("SYED LUQMAAN")).toBe("Syed Luqmaan"));
  it("fixes all lowercase names", () => expect(displayName("syed luqmaan")).toBe("Syed Luqmaan"));
  it("keeps names people typed with care", () => expect(displayName("Ravi McDonald")).toBe("Ravi McDonald"));
  it("handles hyphens and apostrophes", () => expect(displayName("ANNE-MARIE O'NEIL")).toBe("Anne-Marie O'Neil"));
  it("returns null for empty input", () => {
    expect(displayName(null)).toBeNull();
    expect(displayName("   ")).toBeNull();
  });
  it("capitalises city and language names", () => expect(displayName("bangalore")).toBe("Bangalore"));
});

describe("firstName", () => {
  it("takes the first word", () => expect(firstName("SYED LUQMAAN")).toBe("Syed"));
  it("is null without a name", () => expect(firstName(undefined)).toBeNull());
});

describe("greeting", () => {
  it("is one of the three greetings", () =>
    expect(["Good morning", "Good afternoon", "Good evening"]).toContain(greeting()));
});
