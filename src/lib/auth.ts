import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "expert" | "institution";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: Role | null;
  status: "active" | "suspended";
  is_admin: boolean;
  is_verified: boolean;
  created_at: string;
};

/**
 * Signed-in user + profile, loaded once per request.
 * getClaims() verifies the session token's signature (locally when the project uses
 * asymmetric signing keys), so pages don't make an extra round trip to Supabase Auth.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) return { user: null, profile: null };
  const user = { id: claims.sub, email: (claims.email as string | undefined) ?? null };

  const { data: row } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, role, status, is_admin, is_verified, created_at")
    .eq("id", user.id)
    .single();

  return { user, profile: (row as Profile | null) ?? null };
});

/** Just "is someone signed in?" (no database query). For public pages that only switch a button. */
export async function getSignedInUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}

/** Where a signed-in user belongs. */
export function homePathFor(profile: Profile | null): string {
  if (!profile) return "/login";
  if (profile.status === "suspended") return "/suspended";
  if (!profile.role) return "/onboarding";
  return profile.role === "expert" ? "/expert" : "/institution";
}

/** Use at the top of a role's layout. */
export async function requireRole(role: Role): Promise<Profile> {
  const { user, profile } = await getSession();
  if (!user || !profile) redirect("/login");
  if (profile.status === "suspended") redirect("/suspended");
  if (profile.role !== role) redirect(homePathFor(profile));
  return profile;
}
