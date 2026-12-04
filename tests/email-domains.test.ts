import { describe, expect, it } from "vitest";
import { emailDomain, isPersonalEmail, isValidEmail } from "@/lib/email-domains";

describe("email rules", () => {
  it("accepts normal emails", () => {
    expect(isValidEmail("someone@college.edu.in")).toBe(true);
    expect(isValidEmail(" Someone@Gmail.com ")).toBe(true);
  });
  it("rejects broken emails", () => {
    for (const bad of ["", "abc", "a@b", "a @b.com", "a@b.c"]) expect(isValidEmail(bad)).toBe(false);
  });
  it("spots personal email providers (institutions must use official email)", () => {
    expect(isPersonalEmail("x@gmail.com")).toBe(true);
    expect(isPersonalEmail("x@YAHOO.co.in")).toBe(true);
    expect(isPersonalEmail("principal@rvce.edu.in")).toBe(false);
  });
  it("extracts the domain", () => expect(emailDomain("A@Inedx.ORG")).toBe("inedx.org"));
});
