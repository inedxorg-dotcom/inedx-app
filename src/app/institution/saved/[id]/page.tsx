import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireActiveInstitution } from "@/lib/institution";
import { getOpenRequests, getTeamLists, listsFor } from "@/lib/institution-data";
import { createClient } from "@/lib/supabase/server";
import { deleteShortlist } from "@/app/institution/actions";
import { ExpertCard, type ExpertHit } from "@/components/institution/expert-card";
import { ConfirmButton } from "@/components/ui/confirm-button";

export const metadata: Metadata = { title: "Saved list" };

export default async function SavedList({ params }: { params: Promise<{ id: string }> }) {
  await requireActiveInstitution();
  const { id } = await params;
  const [lists, open] = await Promise.all([getTeamLists(), getOpenRequests()]);
  const list = lists.find((l) => l.id === id);
  if (!list) redirect("/institution/saved"); // deleted (maybe by a colleague)

  // Experts in this list who are still public and active (search returns only those).
  const supabase = await createClient();
  const { data } = await supabase.rpc("search_experts", {
    p_q: "", p_industry: "", p_city: "", p_mode: "", p_type: "", p_verified: false, p_limit: 50, p_offset: 0,
  });
  let experts = ((data ?? []) as ExpertHit[]).filter((e) => list.experts.has(e.profile_id));
  // Lists over 50 public experts: fetch the rest page by page.
  for (let offset = 50; list.experts.size > experts.length && offset < 1000; offset += 50) {
    const { data: more } = await supabase.rpc("search_experts", {
      p_q: "", p_industry: "", p_city: "", p_mode: "", p_type: "", p_verified: false, p_limit: 50, p_offset: offset,
    });
    const rows = (more ?? []) as ExpertHit[];
    if (!rows.length) break;
    experts = experts.concat(rows.filter((e) => list.experts.has(e.profile_id)));
  }
  const hidden = list.experts.size - experts.length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 sm:gap-5">
      <Link href="/institution/saved" className="w-fit text-sm font-semibold text-brand hover:underline">
        ← Saved
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{list.name}</h1>
          <p className="mt-1 text-[15px] text-muted">
            {experts.length} expert{experts.length === 1 ? "" : "s"} · shared with your team
          </p>
        </div>
        <ConfirmButton action={deleteShortlist} fields={{ id: list.id }} label="Delete list" confirm={`Delete "${list.name}"?`} body="The experts stay on InEdX. Only this list is removed." danger redirectTo="/institution/saved" />
      </div>

      {experts.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {experts.map((e) => (
            <li key={e.profile_id}>
              <ExpertCard e={e} lists={listsFor(lists, e.profile_id)} openRequestId={open.get(e.profile_id)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <p className="text-[15px] text-muted">This list is empty. Tap the bookmark on any expert to add them.</p>
          <Link href="/institution/experts" className="mt-4 inline-flex h-10 items-center rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover">
            Find experts
          </Link>
        </div>
      )}
      {hidden > 0 && <p className="text-sm text-muted">{hidden} saved expert{hidden === 1 ? " has" : "s have"} hidden their profile for now.</p>}
    </div>
  );
}
