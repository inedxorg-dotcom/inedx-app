"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInstitution } from "@/lib/institution";
import { sendNewRequestEmail } from "@/lib/notify";
import { ENGAGEMENT_TYPES } from "@/lib/expert-constants";
import type { ActionState } from "@/app/expert/actions";

const done = (extra?: Partial<ActionState> & { id?: string }): ActionState & { id?: string } => ({ error: null, ok: true, at: Date.now(), ...extra });
const fail = (error: string): ActionState => ({ error, ok: false, at: Date.now() });

const optText = (max: number) => z.string().trim().max(max).optional().default("");
const optInt = (max: number) =>
  z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((v) => v.replace(/[,\s₹]/g, ""))
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= max), "Enter a whole number.")
    .transform((v) => (v === "" ? null : Number(v)));

const requestSchema = z
  .object({
    expertId: z.string().uuid(),
    type: z.enum(ENGAGEMENT_TYPES.map((t) => t.key) as [string, ...string[]], { message: "Choose what you need." }),
    topic: z.string().trim().min(3, "Enter the topic.").max(160),
    details: optText(2000),
    mode: z.enum(["online", "in_person"], { message: "Choose online or in person." }),
    location: optText(120),
    date: z
      .string()
      .trim()
      .optional()
      .default("")
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a valid date."),
    dateNote: optText(120),
    duration: optText(60),
    audience: optText(120),
    audienceSize: optInt(100000),
    fee: optInt(10000000),
  })
  .refine((v) => v.mode === "online" || v.location !== "", { message: "Enter where the session will be.", path: ["location"] });

export async function sendRequest(_prev: ActionState, fd: FormData): Promise<ActionState & { id?: string }> {
  const parsed = requestSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const v = parsed.data;

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("send_request", {
    p_expert: v.expertId,
    p_type: v.type,
    p_topic: v.topic,
    p_details: v.details,
    p_mode: v.mode,
    p_location: v.mode === "online" ? "" : v.location,
    p_date: v.date || null,
    p_date_note: v.dateNote,
    p_duration: v.duration,
    p_audience: v.audience,
    p_audience_size: v.audienceSize,
    p_fee: v.fee,
  });
  if (error || !id) return fail(error?.message ?? "We couldn't send the request. Please try again.");

  after(() => sendNewRequestEmail(String(id)));
  revalidatePath("/institution", "layout");
  return done({ id: String(id) });
}

export async function closeRequest(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  const status = String(fd.get("status") ?? "");
  if (!z.string().uuid().safeParse(id).success || !["withdrawn", "completed"].includes(status)) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_request", { p_id: id, p_status: status });
  if (error) throw new Error(error.message);
  revalidatePath("/institution", "layout");
}

// ---------------------------------------------------------------------
// Shortlists
// ---------------------------------------------------------------------
async function myInstitutionId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.rpc("my_institution");
  return (data as string | null) ?? null;
}

export async function createShortlist(_prev: ActionState, fd: FormData): Promise<ActionState & { id?: string }> {
  const name = z.string().trim().min(1, "Give the list a name.").max(80).safeParse(fd.get("name") ?? "");
  if (!name.success) return fail(name.error.issues[0]?.message ?? "Give the list a name.");
  const supabase = await createClient();
  const inst = await myInstitutionId(supabase);
  if (!inst) return fail("Only verified institutions can save experts.");
  const { data, error } = await supabase.from("shortlists").insert({ institution_id: inst, name: name.data }).select("id").single();
  if (error) return fail("We couldn't create the list. Please try again.");

  // Optionally add an expert straight away ("New list" from an expert's card).
  const expertId = String(fd.get("expertId") ?? "");
  if (z.string().uuid().safeParse(expertId).success) {
    await supabase.from("shortlist_items").insert({ shortlist_id: data.id, expert_id: expertId });
  }
  revalidatePath("/institution", "layout");
  return done({ id: data.id });
}

export async function toggleSaved(input: { shortlistId: string; expertId: string; add: boolean }): Promise<{ error: string | null }> {
  const ids = z.object({ shortlistId: z.string().uuid(), expertId: z.string().uuid(), add: z.boolean() }).safeParse(input);
  if (!ids.success) return { error: "Something went wrong." };
  const supabase = await createClient();
  const { shortlistId, expertId, add } = ids.data;
  const { error } = add
    ? await supabase.from("shortlist_items").upsert({ shortlist_id: shortlistId, expert_id: expertId }, { onConflict: "shortlist_id,expert_id", ignoreDuplicates: true })
    : await supabase.from("shortlist_items").delete().eq("shortlist_id", shortlistId).eq("expert_id", expertId);
  if (error) return { error: "We couldn't update the list. Please try again." };
  revalidatePath("/institution", "layout");
  return { error: null };
}

export async function deleteShortlist(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) return;
  const supabase = await createClient();
  await supabase.from("shortlists").delete().eq("id", id);
  revalidatePath("/institution", "layout");
}

// ---------------------------------------------------------------------
// Institution page and team
// ---------------------------------------------------------------------
const pageSchema = z.object({
  about: optText(2000),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v), "Enter a valid website."),
  naac: z
    .string()
    .trim()
    .max(10)
    .refine((v) => v === "" || /^(A\+\+|A\+|A|B\+\+|B\+|B|C|D)$/i.test(v), "Choose a NAAC grade."),
});

export async function updateInstitutionPage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = pageSchema.safeParse({ about: fd.get("about") ?? "", website: fd.get("website") ?? "", naac: fd.get("naac") ?? "" });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const v = parsed.data;
  const website = v.website && !/^https?:\/\//i.test(v.website) ? `https://${v.website}` : v.website;
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_institution_page", { p_about: v.about, p_website: website, p_naac: v.naac });
  if (error) return fail(error.message);
  revalidatePath("/institution", "layout");
  revalidatePath("/i/[slug]", "page");
  return done();
}

const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function uploadLogo(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getInstitution();
  if (!ctx?.active || !ctx.institution.directory_id) return fail("Only verified institutions can add a logo.");
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a picture.");
  const ext = LOGO_TYPES[file.type];
  if (!ext) return fail("Use a PNG, JPG or WebP picture.");
  if (file.size > 1024 * 1024) return fail("The logo must be under 1 MB.");

  const admin = createAdminClient();
  const path = `${ctx.institution.directory_id}/logo-${Date.now()}.${ext}`;
  const { error } = await admin.storage.from("logos").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return fail("We couldn't upload the logo. Please try again.");
  const url = admin.storage.from("logos").getPublicUrl(path).data.publicUrl;
  await admin.from("directory").update({ logo_url: url }).eq("id", ctx.institution.directory_id);
  revalidatePath("/institution", "layout");
  return done();
}

export async function manageMember(fd: FormData) {
  const profileId = String(fd.get("profileId") ?? "");
  const approve = String(fd.get("approve") ?? "") === "true";
  if (!z.string().uuid().safeParse(profileId).success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("manage_team_member", { p_profile: profileId, p_approve: approve });
  if (error) throw new Error(error.message);
  revalidatePath("/institution/team");
}
