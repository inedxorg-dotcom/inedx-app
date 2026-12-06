import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Profile views and search appearances, for the expert's activity feed.
 * Written by the server only, after the page has been sent, so they never slow a page down.
 * A failure here is never shown to anyone: activity is nice to have, not critical.
 */

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|linkedin|discord|embed|headless|lighthouse|curl|wget|python|go-http|node-fetch|axios/i;

/** A one-way hash for an anonymous visitor (never stored as an IP), or null for bots and link previews. */
export async function visitorKey(): Promise<string | null> {
  const h = await headers();
  if (h.get("next-router-prefetch") || h.get("purpose") === "prefetch") return null;
  const ua = h.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return null;
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "inedx";
  return "v-" + createHash("sha256").update(`${ip}|${ua}|${salt}`).digest("hex").slice(0, 32);
}

export async function recordProfileView(v: {
  slug: string;
  viewerKey: string;
  source: "public" | "institution";
  institutionId?: string | null;
  viewerUserId?: string | null;
}) {
  try {
    const { error } = await createAdminClient().rpc("record_profile_view", {
      p_slug: v.slug,
      p_viewer_key: v.viewerKey,
      p_source: v.source,
      p_institution: v.institutionId ?? null,
      p_viewer_user: v.viewerUserId ?? null,
    });
    if (error) console.warn("[activity] view not recorded:", error.message);
  } catch (e) {
    console.warn("[activity] view not recorded:", (e as Error).message);
  }
}

export async function recordSearchAppearances(institutionId: string, query: string, expertIds: string[]) {
  if (expertIds.length === 0) return;
  try {
    const { error } = await createAdminClient().rpc("record_search_appearances", {
      p_institution: institutionId,
      p_query: query.slice(0, 100),
      p_experts: expertIds.slice(0, 50),
    });
    if (error) console.warn("[activity] search not recorded:", error.message);
  } catch (e) {
    console.warn("[activity] search not recorded:", (e as Error).message);
  }
}
