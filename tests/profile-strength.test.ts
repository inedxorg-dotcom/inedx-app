import { describe, expect, it } from "vitest";
import { profileStrength, type ExpertBundle } from "@/lib/expert";

const base = (): Pick<ExpertBundle, "profile" | "expert" | "experiences" | "education"> => ({
  profile: { avatar_url: null } as ExpertBundle["profile"],
  expert: {
    headline: null, current_title: null, current_company: null, about: null, skills: [],
    teaching_topics: [], engagement_types: [], delivery_modes: [], city: null,
  } as unknown as ExpertBundle["expert"],
  experiences: [],
  education: [],
});

describe("profileStrength", () => {
  it("is 0% for an empty profile, with every step listed", () => {
    const s = profileStrength(base());
    expect(s.score).toBe(0);
    expect(s.items.every((i) => !i.done)).toBe(true);
  });

  it("weights add up to exactly 100%", () => {
    expect(profileStrength(base()).items.reduce((t, i) => t + i.weight, 0)).toBe(100);
  });

  it("is 100% for a complete profile", () => {
    const b = base();
    b.profile.avatar_url = "https://x/y.jpg";
    Object.assign(b.expert, {
      headline: "Cloud architect", current_title: "Architect", current_company: "Infosys",
      about: "x".repeat(80), skills: ["a", "b", "c", "d", "e"], teaching_topics: ["t1", "t2"],
      engagement_types: ["guest_lecture"], delivery_modes: ["online"], city: "Bengaluru",
    });
    b.experiences = [{}] as ExpertBundle["experiences"];
    b.education = [{}] as ExpertBundle["education"];
    expect(profileStrength(b).score).toBe(100);
  });

  it("needs a real about section (80+ characters)", () => {
    const b = base();
    b.expert.about = "Too short";
    expect(profileStrength(b).items.find((i) => i.label.includes("about"))?.done).toBe(false);
  });

  it("every step links to a section of the profile editor", () => {
    for (const i of profileStrength(base()).items) expect(i.href).toMatch(/^\/expert\/profile#[a-z]+$/);
  });
});
