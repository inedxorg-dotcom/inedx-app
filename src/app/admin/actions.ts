"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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
  await run(
    "admin_set_verified",
    { p_profile: str(form, "profileId"), p_value: str(form, "value") === "true" },
    ["/admin/members", "/admin/experts", "/admin"],
  );
}

export async function setStatus(form: FormData) {
  await run(
    "admin_set_status",
    { p_profile: str(form, "profileId"), p_status: str(form, "status"), p_reason: str(form, "reason") },
    ["/admin/members", "/admin"],
  );
}

export async function reviewInstitution(form: FormData) {
  await run(
    "admin_review_institution",
    { p_institution: str(form, "institutionId"), p_status: str(form, "status"), p_note: str(form, "note") },
    ["/admin/institutions", "/admin"],
  );
}

export async function closeReport(form: FormData) {
  await run(
    "admin_close_report",
    { p_report: str(form, "reportId"), p_status: str(form, "status") },
    ["/admin/reports", "/admin"],
  );
}
