import { redirect } from "next/navigation";
import { getSession, type Profile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Admin pages: must be an admin AND have passed the authenticator step. */
export async function requireAdmin(): Promise<Profile> {
  const { user, profile } = await getSession();
  if (!user || !profile?.is_admin) redirect("/admin/login");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel !== "aal2") redirect("/admin/login");

  return profile;
}
