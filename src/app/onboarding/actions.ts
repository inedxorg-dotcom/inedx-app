"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { after } from "next/server";
import { claimReferral } from "@/lib/referrals";
import { sendInstitutionJoinedEmails, sendSignupAlert } from "@/lib/notify";
import type { DirectoryHit } from "@/components/institution/institution-search";

export type FormState = { error: string | null };

export async function becomeExpert(): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("become_expert");
  if (error) return { error: error.message };
  const userId = await currentUserId(supabase);
  await claimReferral(userId);
  if (userId) after(() => sendSignupAlert(userId, "expert"));
  redirect("/expert");
}

const institutionSchema = z.object({
  directoryId: z.string().uuid("Choose your institution from the list."),
  designation: z.string().trim().min(2, "Enter your designation.").max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^[+\d][\d\s-]{6,18}$/.test(v), "Enter a valid phone number."),
});

export async function registerInstitution(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = institutionSchema.safeParse({
    directoryId: formData.get("directoryId") ?? "",
    designation: formData.get("designation") ?? "",
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_institution_v2", {
    p_directory: parsed.data.directoryId,
    p_designation: parsed.data.designation,
    p_phone: parsed.data.phone,
  });
  if (error) return { error: error.message };

  const userId = await currentUserId(supabase);
  await claimReferral(userId);
  const institutionId = (data as { institution_id?: string } | null)?.institution_id;
  if (institutionId) after(() => sendInstitutionJoinedEmails(institutionId, userId));
  if (userId) after(() => sendSignupAlert(userId, "institution"));
  redirect("/institution");
}

const suggestSchema = z.object({
  name: z.string().trim().min(3, "Enter the institution's full name.").max(200),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  state: z.string().trim().max(80),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v), "Enter a valid website."),
  kind: z.enum(["university", "college", "institute"]),
});

/** "Can't find your institution? Add it." Returns the new entry for the picker. */
export async function suggestInstitution(input: unknown): Promise<{ error: string | null; hit?: DirectoryHit }> {
  const parsed = suggestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the details." };
  const v = parsed.data;
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("suggest_directory", {
    p_name: v.name,
    p_city: v.city,
    p_state: v.state,
    p_website: v.website,
    p_kind: v.kind,
  });
  if (error || !id) return { error: error?.message ?? "We couldn't add it. Please try again." };
  return {
    error: null,
    hit: {
      id: String(id),
      slug: "",
      name: v.name,
      short_name: null,
      kind: v.kind,
      category: null,
      city: v.city,
      state: v.state || null,
      country: "India",
      is_partner: false,
    },
  };
}

async function currentUserId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  return String(data?.claims?.sub ?? "");
}
