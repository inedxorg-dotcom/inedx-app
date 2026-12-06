import "server-only";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export const REF_COOKIE = "inedx_ref";
export const isReferralCode = (c: string) => /^[a-z0-9]{4,32}$/.test(c);

/** Who owns this invite code (null if unknown, or if referrals aren't set up in the database yet). */
export async function findReferrer(code: string): Promise<{ id: string; full_name: string | null } | null> {
  if (!isReferralCode(code)) return null;
  try {
    const { data } = await createAdminClient().from("profiles").select("id, full_name").eq("referral_code", code).maybeSingle();
    return (data as { id: string; full_name: string | null } | null) ?? null;
  } catch {
    return null;
  }
}

/**
 * Called once when a new account picks expert or institution.
 * Records who invited them (from the invite-link cookie), then forgets the cookie.
 * Never blocks sign-up: any problem is ignored.
 */
export async function claimReferral(userId: string) {
  try {
    const jar = await cookies();
    const code = jar.get(REF_COOKIE)?.value;
    if (!code) return;
    jar.delete(REF_COOKIE);
    const referrer = await findReferrer(code);
    if (!referrer || referrer.id === userId) return;
    await createAdminClient()
      .from("profiles")
      .update({ referred_by: referrer.id, referred_at: new Date().toISOString() })
      .eq("id", userId)
      .is("referred_by", null);
  } catch (e) {
    console.error("claimReferral", e);
  }
}

/** The signed-in user's invite code and how many accounts joined with it. */
export async function inviteStats(userId: string): Promise<{ code: string | null; joined: number }> {
  try {
    const admin = createAdminClient();
    const [{ data }, { count }] = await Promise.all([
      admin.from("profiles").select("referral_code").eq("id", userId).maybeSingle(),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("referred_by", userId),
    ]);
    return { code: (data as { referral_code?: string } | null)?.referral_code ?? null, joined: count ?? 0 };
  } catch {
    return { code: null, joined: 0 };
  }
}
