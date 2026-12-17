"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { syncPendingPayments } from "@/lib/payments";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendVerifiedEmail } from "@/lib/email";
import { sendInstitutionVerifiedEmail } from "@/lib/notify";
import { sendOpeningEmails } from "@/lib/openings";

function str(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

async function run(fn: string, args: Record<string, unknown>, paths: string[]) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  paths.forEach((p) => revalidatePath(p));
}

export async function setVerified(form: FormData) {
  const profileId = str(form, "profileId");
  const value = str(form, "value") === "true";
  await run("admin_set_verified", { p_profile: profileId, p_value: value }, ["/admin/members", "/admin/experts", "/admin"]);
  // Tell the expert, only when the tick is given (never when removed). Sent after the page responds.
  if (value) after(() => sendVerifiedEmail(profileId));
}

export async function setStatus(form: FormData) {
  await run(
    "admin_set_status",
    { p_profile: str(form, "profileId"), p_status: str(form, "status"), p_reason: str(form, "reason") },
    ["/admin/members", "/admin"],
  );
}

export async function reviewInstitution(form: FormData) {
  const institutionId = str(form, "institutionId");
  const status = str(form, "status");
  await run(
    "admin_review_institution",
    { p_institution: institutionId, p_status: status, p_note: str(form, "note") },
    ["/admin/institutions", "/admin"],
  );
  if (status === "verified") after(() => sendInstitutionVerifiedEmail(institutionId));
}

const list = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/** Edit a directory entry (name, short name, domains, Founding Partner…). Admins only (row rules). */
export async function updateDirectory(form: FormData) {
  const id = str(form, "id");
  const kind = str(form, "kind");
  const status = str(form, "status");
  const patch = {
    name: str(form, "name").slice(0, 200),
    short_name: str(form, "short_name").slice(0, 40) || null,
    aliases: list(str(form, "aliases")).slice(0, 20),
    kind: ["university", "college", "institute"].includes(kind) ? kind : "college",
    city: str(form, "city").slice(0, 80) || null,
    state: str(form, "state").slice(0, 80) || null,
    country: str(form, "country").slice(0, 60) || "India",
    website: str(form, "website").slice(0, 300) || null,
    domains: list(str(form, "domains").toLowerCase()).filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)).slice(0, 10),
    is_partner: str(form, "is_partner") === "on",
    status: ["approved", "pending", "rejected"].includes(status) ? status : "approved",
  };
  if (patch.name.length < 2) throw new Error("Name is required.");
  const supabase = await createClient();
  const { error } = await supabase.from("directory").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/directory");
  revalidatePath("/i/[slug]", "page");
}

export async function setDirectoryStatus(form: FormData) {
  const status = str(form, "status");
  if (!["approved", "rejected"].includes(status)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("directory").update({ status }).eq("id", str(form, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/directory");
}

export async function closeReport(form: FormData) {
  await run(
    "admin_close_report",
    { p_report: str(form, "reportId"), p_status: str(form, "status") },
    ["/admin/reports", "/admin"],
  );
}

/** Experts → "Check payment": asks Razorpay whether this expert's unfinished payment went through. */
export async function checkExpertPayment(form: FormData) {
  await requireAdmin();
  const profileId = str(form, "profileId");
  const check = await syncPendingPayments(profileId);
  const result = check.activated ? "activated" : check.refunded ? "refunded" : check.pending ? "unpaid" : "no-order";
  revalidatePath("/admin/experts");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  redirect(`/admin/experts?filter=${encodeURIComponent(str(form, "filter") || "pending_payment")}&checked=${result}`);
}

/** Openings → "Post": saves the opening, then emails every expert after the page responds. */
export async function postOpening(form: FormData) {
  await requireAdmin();
  const title = str(form, "title").slice(0, 140);
  const body = str(form, "body").slice(0, 8000);
  if (title.length < 3) throw new Error("Add a title.");
  if (body.length < 10) throw new Error("Add the details.");
  const email = str(form, "contact_email").slice(0, 200);
  const phone = str(form, "contact_phone").slice(0, 40);
  if (!email && !phone) throw new Error("Add a contact email or phone number.");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Add a valid contact email.");
  if (phone && phone.replace(/\D/g, "").length < 7) throw new Error("Add a valid contact phone number.");
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("admin_post_opening", { p_title: title, p_body: body, p_email: email || null, p_phone: phone || null });
  if (error) throw new Error(error.message);
  if (str(form, "email") === "on") after(() => sendOpeningEmails(id as string));
  revalidatePath("/admin/openings");
  revalidatePath("/expert", "layout");
  redirect(`/admin/openings/${id}?posted=1`);
}

export async function setOpeningStatus(form: FormData) {
  const id = str(form, "openingId");
  await run("admin_set_opening_status", { p_opening: id, p_status: str(form, "status") }, ["/admin/openings", `/admin/openings/${id}`]);
  revalidatePath("/expert", "layout");
}

/** Openings → "Send remaining": emails the experts who haven't had it yet (after a limit or an error). */
export async function resendOpeningEmails(form: FormData) {
  await requireAdmin();
  const id = str(form, "openingId");
  after(() => sendOpeningEmails(id));
  revalidatePath(`/admin/openings/${id}`);
}
