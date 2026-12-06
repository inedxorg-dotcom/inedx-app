import { cache } from "react";
import { redirect } from "next/navigation";
import { requireRole, type Profile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export * from "@/lib/expert-constants";

export type ExpertProfile = {
  profile_id: string;
  slug: string;
  membership_status: "pending_payment" | "active";
  membership_paid_at: string | null;
  profile_setup_done: boolean;
  headline: string | null;
  cover_url: string | null;
  about: string | null;
  current_title: string | null;
  current_company: string | null;
  city: string | null;
  state: string | null;
  industry: string | null;
  years_experience: number | null;
  linkedin_url: string | null;
  website_url: string | null;
  skills: string[];
  teaching_topics: string[];
  languages: string[];
  engagement_types: string[];
  delivery_modes: string[];
  travel_cities: string[];
  availability: string | null;
  is_public: boolean;
  phone: string | null;
  fee_min_inr: number | null;
  fee_max_inr: number | null;
  resume_path: string | null;
  resume_uploaded_at: string | null;
  resume_draft: ResumeDraft | null;
};

export type Experience = {
  id: string;
  title: string;
  company: string;
  employment_type: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  sort_order: number;
};

export type Education = {
  id: string;
  institution: string;
  degree: string | null;
  field: string | null;
  start_year: number | null;
  end_year: number | null;
  grade: string | null;
  description: string | null;
  sort_order: number;
};

export type Certification = {
  id: string;
  name: string;
  issuer: string | null;
  issued_on: string | null;
  credential_url: string | null;
  sort_order: number;
};

export type Highlight = {
  id: string;
  kind: string;
  title: string;
  organisation: string | null;
  happened_on: string | null;
  url: string | null;
  description: string | null;
  sort_order: number;
};

/** What the AI reads from a resume. Stored on the profile until the expert applies it. */
export type ResumeDraft = {
  full_name: string | null;
  headline: string | null;
  about: string | null;
  current_title: string | null;
  current_company: string | null;
  city: string | null;
  state: string | null;
  industry: string | null;
  years_experience: number | null;
  linkedin_url: string | null;
  website_url: string | null;
  skills: string[];
  teaching_topics: string[];
  languages: string[];
  experiences: {
    title: string;
    company: string;
    location: string | null;
    start_date: string | null; // YYYY-MM
    end_date: string | null; // YYYY-MM
    is_current: boolean;
    description: string | null;
  }[];
  education: {
    institution: string;
    degree: string | null;
    field: string | null;
    start_year: number | null;
    end_year: number | null;
    grade: string | null;
  }[];
  certifications: { name: string; issuer: string | null; issued_on: string | null }[];
  highlights: { kind: string; title: string; organisation: string | null; happened_on: string | null }[];
};

export type ExpertBundle = {
  profile: Profile;
  expert: ExpertProfile;
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
  highlights: Highlight[];
};

/** Expert account + expert profile. Redirects to payment unless `allowUnpaid`. */
// Loaded once per request, however many layouts and pages ask for it.
const loadExpert = cache(async () => {
  const profile = await requireRole("expert");
  const supabase = await createClient();
  const { data } = await supabase.from("expert_profiles").select("*").eq("profile_id", profile.id).maybeSingle();
  const expert = data as ExpertProfile | null;
  if (!expert) throw new Error("Your expert profile could not be loaded. Please refresh the page.");
  return { profile, expert };
});

export async function requireExpert(allowUnpaid = false) {
  const result = await loadExpert();
  if (!allowUnpaid && result.expert.membership_status !== "active") redirect("/expert/activate");
  return result;
}

/** Everything on an expert's profile, for the editor and dashboard. */
export async function loadExpertBundle(): Promise<ExpertBundle> {
  const { profile, expert } = await requireExpert();
  const supabase = await createClient();
  const [ex, ed, ce, hi] = await Promise.all([
    supabase.from("expert_experiences").select("*").eq("profile_id", profile.id)
      .order("is_current", { ascending: false }).order("start_date", { ascending: false, nullsFirst: false }),
    supabase.from("expert_education").select("*").eq("profile_id", profile.id)
      .order("end_year", { ascending: false, nullsFirst: false }),
    supabase.from("expert_certifications").select("*").eq("profile_id", profile.id)
      .order("issued_on", { ascending: false, nullsFirst: false }),
    supabase.from("expert_highlights").select("*").eq("profile_id", profile.id)
      .order("happened_on", { ascending: false, nullsFirst: false }),
  ]);
  return {
    profile,
    expert,
    experiences: (ex.data ?? []) as Experience[],
    education: (ed.data ?? []) as Education[],
    certifications: (ce.data ?? []) as Certification[],
    highlights: (hi.data ?? []) as Highlight[],
  };
}

export type StrengthItem = { label: string; done: boolean; weight: number; href: string };

/** Profile strength out of 100, with the checklist that drives it. */
export function profileStrength(b: Pick<ExpertBundle, "profile" | "expert" | "experiences" | "education">) {
  const e = b.expert;
  const items: StrengthItem[] = [
    { label: "Add a profile photo", done: !!b.profile.avatar_url, weight: 10, href: "/expert/profile#photo" },
    { label: "Write a headline", done: !!e.headline, weight: 10, href: "/expert/profile#basics" },
    { label: "Add your current role", done: !!(e.current_title && e.current_company), weight: 10, href: "/expert/profile#basics" },
    { label: "Write an about section", done: (e.about?.length ?? 0) >= 80, weight: 10, href: "/expert/profile#basics" },
    { label: "Add your work experience", done: b.experiences.length > 0, weight: 15, href: "/expert/profile#experience" },
    { label: "Add your education", done: b.education.length > 0, weight: 5, href: "/expert/profile#education" },
    { label: "Add at least 5 skills", done: e.skills.length >= 5, weight: 10, href: "/expert/profile#skills" },
    { label: "List topics you can teach", done: e.teaching_topics.length >= 2, weight: 15, href: "/expert/profile#teaching" },
    { label: "Choose how you engage with institutions", done: e.engagement_types.length > 0 && e.delivery_modes.length > 0, weight: 10, href: "/expert/profile#teaching" },
    { label: "Add your city", done: !!e.city, weight: 5, href: "/expert/profile#basics" },
  ];
  const score = items.reduce((s, i) => s + (i.done ? i.weight : 0), 0);
  return { score, items };
}

export function publicProfileUrl(slug: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
  return `${base}/e/${slug}`;
}
