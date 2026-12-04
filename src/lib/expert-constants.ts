// Safe to import from client components (no server code here).

export const MEMBERSHIP_FEE_PAISE = 29900; // ₹299, one time

export const ENGAGEMENT_TYPES = [
  { key: "guest_lecture", label: "Guest lectures" },
  { key: "workshop", label: "Workshops" },
  { key: "fdp", label: "Faculty development (FDP)" },
  { key: "curriculum_review", label: "Curriculum review" },
  { key: "research_guidance", label: "Research guidance" },
  { key: "mentoring", label: "Student mentoring" },
  { key: "placement_training", label: "Placement training" },
  { key: "industrial_visit", label: "Industrial visits" },
  { key: "hackathon_judging", label: "Hackathon judging" },
  { key: "advisory_board", label: "Advisory boards" },
  { key: "project_guidance", label: "Project guidance" },
] as const;

export const DELIVERY_MODES = [
  { key: "online", label: "Online" },
  { key: "in_person", label: "In person" },
] as const;

export const HIGHLIGHT_KINDS = [
  { key: "college_session", label: "Session at an institution" },
  { key: "talk", label: "Talk or keynote" },
  { key: "publication", label: "Publication" },
  { key: "award", label: "Award" },
  { key: "patent", label: "Patent" },
  { key: "other", label: "Other" },
] as const;

export function labelFor(list: readonly { key: string; label: string }[], key: string) {
  return list.find((i) => i.key === key)?.label ?? key;
}

export function formatMonth(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
}
