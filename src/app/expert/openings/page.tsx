import type { Metadata } from "next";
import Link from "next/link";
import { requireExpert } from "@/lib/expert";
import { createClient } from "@/lib/supabase/server";
import { BriefcaseIcon, ChevronRight } from "@/components/app/icons";
import { postedOn, type OpeningRow } from "@/lib/opening-format";

export const metadata: Metadata = { title: "Openings" };

export default async function ExpertOpenings() {
  const { profile } = await requireExpert(true);
  const supabase = await createClient();
  const [{ data }, { data: reads }, { data: mine }] = await Promise.all([
    supabase.from("openings").select("id, title, body, status, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("opening_reads").select("opening_id").eq("profile_id", profile.id),
    supabase.from("opening_interests").select("opening_id").eq("profile_id", profile.id),
  ]);
  const rows = (data ?? []) as OpeningRow[];
  const read = new Set((reads ?? []).map((r) => r.opening_id as string));
  const interested = new Set((mine ?? []).map((r) => r.opening_id as string));

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Openings</h1>
        <p className="mt-1 text-[15px] text-muted">Training and teaching work shared by the InEdX team. We also email you each new one.</p>
      </div>

      {rows.length > 0 ? (
        <ul className="surface divide-y divide-line overflow-hidden">
          {rows.map((o) => {
            const isNew = o.status === "open" && !read.has(o.id);
            return (
              <li key={o.id}>
                <Link href={`/expert/openings/${o.id}`} className="flex items-start gap-3.5 px-4 py-4 hover:bg-canvas/60 active:bg-canvas sm:px-5">
                  <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <BriefcaseIcon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={isNew ? "truncate text-[15px] font-bold text-ink" : "truncate text-[15px] font-semibold text-ink"}>{o.title}</span>
                      {isNew && <span className="shrink-0 rounded-full bg-[#CC1016] px-2 py-0.5 text-[11px] font-semibold text-white">New</span>}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{o.body}</span>
                    <span className="mt-1 block text-xs text-subtle">
                      {postedOn(o.created_at)}
                      {o.status === "closed" && " · Closed"}
                      {interested.has(o.id) && <span className="font-semibold text-success"> · ✓ You&apos;re interested</span>}
                    </span>
                  </span>
                  <ChevronRight className="mt-3 size-5 shrink-0 text-subtle" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <section className="flex flex-col items-center surface px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
            <BriefcaseIcon className="size-8" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-ink">No openings yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">When the InEdX team shares training or teaching work, it shows here and we email you.</p>
        </section>
      )}
    </div>
  );
}
