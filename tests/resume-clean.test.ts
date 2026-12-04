import { describe, expect, it } from "vitest";
import { cleanDraft } from "@/lib/resume-ai";

type Raw = Parameters<typeof cleanDraft>[0];
const raw = (over: Partial<Raw> = {}): Raw => ({
  full_name: " Priya Raman ", headline: "Data Scientist", about: "About", current_title: null, current_company: null,
  city: "Bengaluru", state: null, industry: "IT", years_experience: 9, linkedin_url: "linkedin.com/in/priya",
  website_url: "not a url", skills: ["Python", "python ", "Python", "SQL", ""], teaching_topics: [], languages: [],
  experiences: [], education: [], certifications: [], highlights: [], ...over,
});

describe("cleanDraft (keeps AI output safe for the database)", () => {
  it("trims names and removes duplicate or empty skills", () => {
    const d = cleanDraft(raw());
    expect(d.full_name).toBe("Priya Raman");
    expect(d.skills).toEqual(["Python", "python", "SQL"]);
  });

  it("adds https:// to links and drops invalid ones", () => {
    const d = cleanDraft(raw());
    expect(d.linkedin_url).toBe("https://linkedin.com/in/priya");
    expect(d.website_url).toBeNull();
  });

  it("rejects impossible years of experience", () => {
    expect(cleanDraft(raw({ years_experience: 99 })).years_experience).toBeNull();
    expect(cleanDraft(raw({ years_experience: -1 })).years_experience).toBeNull();
  });

  it("fixes dates: bad formats dropped, end before start dropped, current job has no end", () => {
    const d = cleanDraft(
      raw({
        experiences: [
          { title: "A", company: "X", location: null, start_date: "2020-05", end_date: "2019-01", is_current: false, description: null },
          { title: "B", company: "Y", location: null, start_date: "May 2020", end_date: "2024-13", is_current: false, description: null },
          { title: "C", company: "Z", location: null, start_date: "2021-01", end_date: "2023-01", is_current: true, description: null },
        ],
      }),
    );
    expect(d.experiences[0]).toMatchObject({ start_date: "2020-05", end_date: null });
    expect(d.experiences[1]).toMatchObject({ start_date: null, end_date: null });
    expect(d.experiences[2]).toMatchObject({ is_current: true, end_date: null });
  });

  it("drops entries without a title, company or institution", () => {
    const d = cleanDraft(
      raw({
        experiences: [{ title: " ", company: "X", location: null, start_date: null, end_date: null, is_current: false, description: null }],
        education: [{ institution: "", degree: null, field: null, start_year: null, end_year: null, grade: null }],
      }),
    );
    expect(d.experiences).toHaveLength(0);
    expect(d.education).toHaveLength(0);
  });

  it("caps long text and long lists", () => {
    const d = cleanDraft(raw({ headline: "h".repeat(500), skills: Array.from({ length: 80 }, (_, i) => `s${i}`) }));
    expect(d.headline).toHaveLength(160);
    expect(d.skills).toHaveLength(50);
  });

  it("only accepts sensible education years", () => {
    const d = cleanDraft(raw({ education: [{ institution: "IIT", degree: null, field: null, start_year: 1800, end_year: 2015, grade: null }] }));
    expect(d.education[0]).toMatchObject({ start_year: null, end_year: 2015 });
  });
});
