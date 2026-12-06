"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { claimReferral } from "@/lib/referrals";

export type FormState = { error: string | null };

export async function becomeExpert(): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("become_expert");
  if (error) return { error: error.message };
  await claimReferral(await currentUserId(supabase));
  redirect("/expert");
}

const institutionSchema = z.object({
  name: z.string().trim().min(3, "Enter your institution's full name.").max(160),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  website: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v), "Enter a valid website."),
  designation: z.string().trim().min(2, "Enter your designation.").max(120),
});

export async function registerInstitution(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = institutionSchema.safeParse({
    name: formData.get("name") ?? "",
    city: formData.get("city") ?? "",
    website: formData.get("website") ?? "",
    designation: formData.get("designation") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("register_institution", {
    p_name: parsed.data.name,
    p_city: parsed.data.city,
    p_website: parsed.data.website,
    p_designation: parsed.data.designation,
  });
  if (error) return { error: error.message };

  await claimReferral(await currentUserId(supabase));
  redirect("/institution");
}

async function currentUserId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  return String(data?.claims?.sub ?? "");
}
