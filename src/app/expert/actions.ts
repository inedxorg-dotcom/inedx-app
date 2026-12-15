"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import mammoth from "mammoth";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireExpert, type ResumeDraft } from "@/lib/expert";
import { readResume } from "@/lib/resume-ai";
import { reportError } from "@/lib/alerts";
import { after } from "next/server";
import { sendRequestReplyEmail } from "@/lib/notify";
import { sendOpeningInterestAlert } from "@/lib/openings";

export type ActionState = { error: string | null; ok?: boolean; at?: number };

const done = (): ActionState => ({ error: null, ok: true, at: Date.now() });
const fail = (error: string): ActionState => ({ error, ok: false, at: Date.now() });

function refresh() {
  revalidatePath("/expert", "layout");
}

// ---------- form helpers ----------
const text = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters.`).transform((v) => (v === "" ? null : v));

const urlField = z
  .string()
  .trim()
  .max(300)
  .transform((v, ctx) => {
    if (!v) return null;
    const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    try {
      const u = new URL(withScheme);
      if (!u.hostname.includes(".")) throw new Error();
      return u.toString();
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter a valid web address." });
      return z.NEVER;
    }
  });

const intField = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v.replace(/[,\s₹]/g, ""));
      if (!Number.isInteger(n) || n < min || n > max) {
        ctx.addIssue({ code: "custom", message: `Enter a whole number between ${min} and ${max}.` });
        return z.NEVER;
      }
      return n;
    });

const monthField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Choose a valid month." });
      return z.NEVER;
    }
    return `${v}-01`;
  });

function tags(form: FormData, key: string, max: number, len = 80): string[] {
  try {
    const raw = JSON.parse(String(form.get(key) ?? "[]"));
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.map((s) => String(s).trim().slice(0, len)).filter(Boolean))].slice(0, max);
  } catch {
    return [];
  }
}

function fields(form: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")]));
}

function firstIssue(e: z.ZodError) {
  return e.issues[0]?.message ?? "Please check the form.";
}

// =====================================================================
// Profile setup: resume or fill later
// =====================================================================

export async function skipSetup(): Promise<ActionState> {
  const { profile } = await requireExpert();
  const supabase = await createClient();
  const { error } = await supabase.from("expert_profiles").update({ profile_setup_done: true }).eq("profile_id", profile.id);
  if (error) return fail("Something went wrong. Please try again.");
  refresh();
  return done();
}

/** Reads an uploaded resume with AI and stores the draft for review. */
export async function processResume(path: string): Promise<ActionState> {
  const { profile } = await requireExpert();
  if (!path.startsWith(`${profile.id}/`) || path.includes("..")) return fail("Invalid file.");

  const supabase = await createClient();
  const { data: file, error } = await supabase.storage.from("resumes").download(path);
  if (error || !file) return fail("We couldn't open your file. Please upload it again.");

  const lower = path.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  let draft: ResumeDraft;
  try {
    if (lower.endsWith(".pdf")) {
      draft = await readResume({ kind: "pdf", base64: buffer.toString("base64") });
    } else if (lower.endsWith(".docx")) {
      const { value } = await mammoth.extractRawText({ buffer });
      if (value.trim().length < 50) return fail("This document looks empty. Try a PDF instead.");
      draft = await readResume({ kind: "text", text: value.slice(0, 60000) });
    } else {
      return fail("Please upload a PDF or Word (.docx) file.");
    }
  } catch (e) {
    await reportError({
      where: "Resume reading (AI) failed",
      error: e,
      details: { Expert: profile.email, File: path, "Size (KB)": Math.round(buffer.length / 1024) },
    });
    return fail("Our AI couldn't read this resume just now. Press “Try again”, or fill your profile yourself.");
  }

  const { error: saveError } = await supabase
    .from("expert_profiles")
    .update({ resume_path: path, resume_uploaded_at: new Date().toISOString(), resume_draft: draft })
    .eq("profile_id", profile.id);
  if (saveError) return fail(saveError.message);

  refresh();
  return done();
}

/** Copies the reviewed AI draft into the profile. Fills empty fields; adds the lists. */
export async function applyResumeDraft(): Promise<ActionState> {
  const { profile, expert } = await requireExpert();
  const d = expert.resume_draft;
  if (!d) return fail("There is nothing to apply. Upload your resume first.");
  const supabase = await createClient();

  const pick = <T,>(current: T | null, next: T | null) => (current == null || current === "" ? next : current);
  const merge = (a: string[], b: string[], max: number) => [...new Set([...a, ...b])].slice(0, max);

  const { error } = await supabase
    .from("expert_profiles")
    .update({
      headline: pick(expert.headline, d.headline),
      about: pick(expert.about, d.about),
      current_title: pick(expert.current_title, d.current_title),
      current_company: pick(expert.current_company, d.current_company),
      city: pick(expert.city, d.city),
      state: pick(expert.state, d.state),
      industry: pick(expert.industry, d.industry),
      years_experience: pick(expert.years_experience, d.years_experience),
      linkedin_url: pick(expert.linkedin_url, d.linkedin_url),
      website_url: pick(expert.website_url, d.website_url),
      skills: merge(expert.skills, d.skills, 50),
      teaching_topics: merge(expert.teaching_topics, d.teaching_topics, 30),
      languages: merge(expert.languages, d.languages, 15),
      profile_setup_done: true,
      resume_draft: null,
    })
    .eq("profile_id", profile.id);
  if (error) return fail(error.message);

  if (!profile.full_name && d.full_name) {
    await supabase.from("profiles").update({ full_name: d.full_name }).eq("id", profile.id);
  }

  const withOwner = <T extends object>(rows: T[]) => rows.map((r, i) => ({ ...r, profile_id: profile.id, sort_order: i }));
  const dated = (m: string | null) => (m ? `${m}-01` : null);

  const inserts = await Promise.all([
    d.experiences.length &&
      supabase.from("expert_experiences").insert(
        withOwner(d.experiences.map((e) => ({ ...e, start_date: dated(e.start_date), end_date: dated(e.end_date) }))),
      ),
    d.education.length && supabase.from("expert_education").insert(withOwner(d.education)),
    d.certifications.length &&
      supabase.from("expert_certifications").insert(
        withOwner(d.certifications.map((c) => ({ ...c, issued_on: dated(c.issued_on) }))),
      ),
    d.highlights.length &&
      supabase.from("expert_highlights").insert(
        withOwner(d.highlights.map((h) => ({ ...h, happened_on: dated(h.happened_on) }))),
      ),
  ]);
  const failed = inserts.find((r) => r && r.error);
  if (failed && failed.error) return fail(failed.error.message);

  refresh();
  return done();
}

export async function discardResumeDraft() {
  const { profile } = await requireExpert();
  const supabase = await createClient();
  await supabase.from("expert_profiles").update({ resume_draft: null }).eq("profile_id", profile.id);
  refresh();
  redirect("/expert/setup");
}

// =====================================================================
// Profile editor
// =====================================================================

const basicsSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name.").max(120),
  headline: text(160),
  current_title: text(120),
  current_company: text(120),
  industry: text(80),
  years_experience: intField(0, 70),
  city: text(80),
  state: text(80),
  about: text(3000),
  linkedin_url: urlField,
  website_url: urlField,
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^\+?[0-9\s-]{8,18}$/.test(v), "Enter a valid phone number.")
    .transform((v) => (v === "" ? null : v)),
});

export async function saveBasics(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { profile } = await requireExpert();
  const parsed = basicsSchema.safeParse(fields(form, Object.keys(basicsSchema.shape)));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { full_name, ...rest } = parsed.data;

  const supabase = await createClient();
  const [a, b] = await Promise.all([
    supabase.from("profiles").update({ full_name }).eq("id", profile.id),
    supabase.from("expert_profiles").update(rest).eq("profile_id", profile.id),
  ]);
  if (a.error || b.error) return fail((a.error ?? b.error)!.message);
  refresh();
  return done();
}

const ENGAGEMENTS = new Set([
  "guest_lecture", "workshop", "fdp", "curriculum_review", "research_guidance", "mentoring",
  "placement_training", "industrial_visit", "hackathon_judging", "advisory_board", "project_guidance",
]);

export async function saveTeaching(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { profile } = await requireExpert();
  const parsed = z
    .object({ availability: text(200), fee_min_inr: intField(0, 10000000), fee_max_inr: intField(0, 10000000) })
    .safeParse(fields(form, ["availability", "fee_min_inr", "fee_max_inr"]));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { fee_min_inr, fee_max_inr } = parsed.data;
  if (fee_min_inr != null && fee_max_inr != null && fee_max_inr < fee_min_inr) {
    return fail("The maximum fee must be more than the minimum.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("expert_profiles")
    .update({
      ...parsed.data,
      teaching_topics: tags(form, "teaching_topics", 30, 120),
      travel_cities: tags(form, "travel_cities", 30),
      languages: tags(form, "languages", 15, 40),
      engagement_types: form.getAll("engagement_types").map(String).filter((v) => ENGAGEMENTS.has(v)),
      delivery_modes: form.getAll("delivery_modes").map(String).filter((v) => v === "online" || v === "in_person"),
    })
    .eq("profile_id", profile.id);
  if (error) return fail(error.message);
  refresh();
  return done();
}

export async function saveSkills(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { profile } = await requireExpert();
  const supabase = await createClient();
  const { error } = await supabase
    .from("expert_profiles")
    .update({ skills: tags(form, "skills", 50) })
    .eq("profile_id", profile.id);
  if (error) return fail(error.message);
  refresh();
  return done();
}

// ---------- list sections: experience, education, certifications, highlights ----------
const id = z.string().uuid().or(z.literal("")).transform((v) => v || null);

const sections = {
  experience: {
    table: "expert_experiences",
    schema: z.object({
      id,
      title: z.string().trim().min(1, "Enter your job title.").max(120),
      company: z.string().trim().min(1, "Enter the company name.").max(120),
      employment_type: text(40),
      location: text(120),
      start_date: monthField,
      end_date: monthField,
      is_current: z.string().transform((v) => v === "on"),
      description: text(2000),
    }),
  },
  education: {
    table: "expert_education",
    schema: z.object({
      id,
      institution: z.string().trim().min(1, "Enter the institution name.").max(160),
      degree: text(120),
      field: text(120),
      start_year: intField(1950, 2100),
      end_year: intField(1950, 2100),
      grade: text(40),
      description: text(1000),
    }),
  },
  certification: {
    table: "expert_certifications",
    schema: z.object({
      id,
      name: z.string().trim().min(1, "Enter the certification name.").max(160),
      issuer: text(120),
      issued_on: monthField,
      credential_url: urlField,
    }),
  },
  highlight: {
    table: "expert_highlights",
    schema: z.object({
      id,
      kind: z.enum(["college_session", "talk", "publication", "award", "patent", "other"]),
      title: z.string().trim().min(1, "Enter a title.").max(200),
      organisation: text(160),
      happened_on: monthField,
      url: urlField,
      description: text(1000),
    }),
  },
} as const;

export type SectionKey = keyof typeof sections;

export async function saveItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { profile } = await requireExpert();
  const key = String(form.get("section")) as SectionKey;
  const section = sections[key];
  if (!section) return fail("Unknown section.");

  const parsed = section.schema.safeParse(fields(form, Object.keys(section.schema.shape)));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { id: rowId, ...values } = parsed.data as { id: string | null } & Record<string, unknown>;

  if (key === "experience") {
    if (values.is_current) values.end_date = null;
    if (values.start_date && values.end_date && String(values.end_date) < String(values.start_date)) {
      return fail("The end date must be after the start date.");
    }
  }
  if (key === "education" && values.start_year && values.end_year && Number(values.end_year) < Number(values.start_year)) {
    return fail("The end year must be after the start year.");
  }

  const supabase = await createClient();
  const { error } = rowId
    ? await supabase.from(section.table).update(values).eq("id", rowId).eq("profile_id", profile.id)
    : await supabase.from(section.table).insert({ ...values, profile_id: profile.id });
  if (error) return fail(error.message);
  refresh();
  return done();
}

export async function deleteItem(form: FormData) {
  const { profile } = await requireExpert();
  const section = sections[String(form.get("section")) as SectionKey];
  const rowId = String(form.get("id") ?? "");
  if (!section || !z.string().uuid().safeParse(rowId).success) return;
  const supabase = await createClient();
  await supabase.from(section.table).delete().eq("id", rowId).eq("profile_id", profile.id);
  refresh();
}

// ---------- public link, visibility, photo ----------
export async function saveLink(_prev: ActionState, form: FormData): Promise<ActionState> {
  const { profile } = await requireExpert();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_expert_slug", { p_slug: String(form.get("slug") ?? "") });
  if (error) return fail(error.message);
  const { error: visErr } = await supabase
    .from("expert_profiles")
    .update({ is_public: form.get("is_public") === "on" })
    .eq("profile_id", profile.id);
  if (visErr) return fail(visErr.message);
  refresh();
  return done();
}

export async function saveAvatar(publicUrl: string): Promise<ActionState> {
  const { profile } = await requireExpert();
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${profile.id}/`;
  if (!publicUrl.startsWith(base)) return fail("Invalid photo.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", profile.id);
  if (error) return fail(error.message);
  refresh();
  return done();
}

/** Sets or removes the cover photo. Only the expert's own uploaded pictures are accepted. */
export async function saveCover(publicUrl: string | null): Promise<ActionState> {
  const { profile } = await requireExpert();
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${profile.id}/cover-`;
  if (publicUrl !== null && (!publicUrl.startsWith(base) || publicUrl.length > 500)) return fail("Invalid picture.");
  const supabase = await createClient();
  const { error } = await supabase.from("expert_profiles").update({ cover_url: publicUrl }).eq("profile_id", profile.id);
  if (error) return fail(error.message);
  refresh();
  return done();
}

// ---------------------------------------------------------------------
// Requests from institutions
// ---------------------------------------------------------------------
const replySchema = z.discriminatedUnion("answer", [
  z.object({ id: z.string().uuid(), answer: z.literal("accept"), message: z.string().trim().max(1000).optional().default("") }),
  z.object({
    id: z.string().uuid(),
    answer: z.literal("decline"),
    reason: z.enum(["dates", "topic", "fee", "location", "notice", "other"], { message: "Choose a reason for declining." }),
    note: z.string().trim().max(500).optional().default(""),
  }),
]);

export async function respondRequest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = replySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your reply.");
  const v = parsed.data;
  if (v.answer === "decline" && v.reason === "other" && v.note.length < 5) return fail("Please write a short reason.");

  await requireExpert();
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_request", {
    p_id: v.id,
    p_accept: v.answer === "accept",
    p_message: v.answer === "accept" ? v.message : "",
    p_reason: v.answer === "decline" ? v.reason : null,
    p_note: v.answer === "decline" ? v.note : "",
  });
  if (error) return fail(error.message);
  after(() => sendRequestReplyEmail(v.id));
  revalidatePath("/expert", "layout");
  return done();
}

// ---------- openings (posted by the InEdX team) ----------
const openingSchema = z.object({
  id: z.string().uuid(),
  note: z.string().trim().max(2000, "Keep your message under 2000 characters."),
});

/** "I'm interested" on an opening (sending again updates the message). */
export async function respondOpening(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = openingSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your message.");
  const { profile } = await requireExpert();
  const supabase = await createClient();
  const { data: isNew, error } = await supabase.rpc("respond_to_opening", { p_opening: parsed.data.id, p_note: parsed.data.note });
  if (error) return fail(error.message);
  if (isNew) after(() => sendOpeningInterestAlert(parsed.data.id, profile.id));
  revalidatePath(`/expert/openings/${parsed.data.id}`);
  return done();
}

export async function withdrawOpening(fd: FormData) {
  await requireExpert();
  const id = String(fd.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_from_opening", { p_opening: id });
  if (error) throw new Error(error.message);
  revalidatePath(`/expert/openings/${id}`);
}
