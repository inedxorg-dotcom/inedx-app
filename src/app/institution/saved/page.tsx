import type { Metadata } from "next";
import Link from "next/link";
import { requireActiveInstitution } from "@/lib/institution";
import { getTeamLists } from "@/lib/institution-data";
import { BookmarkIcon, ChevronRight } from "@/components/app/icons";
import { NewListForm } from "@/components/institution/new-list-form";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedLists() {
  await requireActiveInstitution();
  const lists = await getTeamLists();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Saved</h1>
        <p className="mt-1 text-[15px] text-muted">Lists of experts, shared with everyone in your team.</p>
      </div>

      {lists.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {lists.map((l) => (
            <li key={l.id}>
              <Link href={`/institution/saved/${l.id}`} className="flex items-center gap-3.5 px-4 py-4 hover:bg-canvas/60 sm:px-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <BookmarkIcon className="size-5" filled />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">{l.name}</span>
                  <span className="block text-sm text-muted">
                    {l.experts.size} expert{l.experts.size === 1 ? "" : "s"}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand">
            <BookmarkIcon className="size-8" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-ink">No saved lists yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
            Tap the bookmark on any expert to save them, or create a list below, like &ldquo;FDP 2027&rdquo;.
          </p>
        </section>
      )}

      <NewListForm />
    </div>
  );
}
