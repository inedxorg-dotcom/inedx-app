import { cache } from "react";
import { redirect } from "next/navigation";
import { requireRole, type Profile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type InstitutionStatus = "pending" | "verified" | "rejected";

export type InstitutionContext = {
  profile: Profile;
  membership: {
    designation: string | null;
    member_role: "owner" | "member";
    approved: boolean;
  };
  institution: {
    id: string;
    name: string;
    city: string | null;
    email_domain: string;
    status: InstitutionStatus;
    review_note: string | null;
    auto_verified: boolean;
    directory_id: string | null;
  };
  directory: {
    slug: string;
    logo_url: string | null;
    about: string | null;
    website: string | null;
    naac_grade: string | null;
    is_partner: boolean;
    kind: string;
    category: string | null;
    state: string | null;
  } | null;
  /** Verified institution AND approved team member: may search and send requests. */
  active: boolean;
};

/** The signed-in institution user, their membership and institution. Loaded once per request. */
export const getInstitution = cache(async (): Promise<InstitutionContext | null> => {
  const profile = await requireRole("institution");
  const supabase = await createClient();
  const { data } = await supabase
    .from("institution_members")
    .select(
      "designation, member_role, approved, institution:institutions(id, name, city, email_domain, status, review_note, auto_verified, directory_id)",
    )
    .eq("profile_id", profile.id)
    .limit(1)
    .maybeSingle();

  const row = data as unknown as (InstitutionContext["membership"] & { institution: InstitutionContext["institution"] | null }) | null;
  if (!row?.institution) return null;

  let directory: InstitutionContext["directory"] = null;
  if (row.institution.directory_id) {
    const { data: d } = await supabase
      .from("directory")
      .select("slug, logo_url, about, website, naac_grade, is_partner, kind, category, state")
      .eq("id", row.institution.directory_id)
      .maybeSingle();
    directory = (d as InstitutionContext["directory"]) ?? null;
  }

  return {
    profile,
    membership: { designation: row.designation, member_role: row.member_role, approved: row.approved },
    institution: row.institution,
    directory,
    active: row.institution.status === "verified" && row.approved,
  };
});

/** For screens that need a verified institution and an approved member (search, requests…). */
export async function requireActiveInstitution(): Promise<InstitutionContext> {
  const ctx = await getInstitution();
  if (!ctx || !ctx.active) redirect("/institution");
  return ctx;
}

export * from "@/lib/request-constants";
