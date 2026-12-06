import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ListState } from "@/components/institution/save-button";

/** The team's saved lists, with which experts are in each. */
export const getTeamLists = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("shortlists")
    .select("id, name, created_at, items:shortlist_items(expert_id)")
    .order("created_at", { ascending: false });
  return ((data ?? []) as { id: string; name: string; created_at: string; items: { expert_id: string }[] }[]).map((l) => ({
    id: l.id,
    name: l.name,
    created_at: l.created_at,
    experts: new Set(l.items.map((i) => i.expert_id)),
  }));
});

export function listsFor(lists: Awaited<ReturnType<typeof getTeamLists>>, expertId: string): ListState[] {
  return lists.map((l) => ({ id: l.id, name: l.name, has: l.experts.has(expertId) }));
}

/** Requests from this team still waiting for a reply, by expert. */
export const getOpenRequests = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("engagement_requests").select("id, expert_id").eq("status", "sent");
  return new Map(((data ?? []) as { id: string; expert_id: string }[]).map((r) => [r.expert_id, r.id]));
});
