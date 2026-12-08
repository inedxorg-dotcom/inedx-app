"use client";

import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import { createShortlist, toggleSaved } from "@/app/institution/actions";
import { BookmarkIcon } from "@/components/app/icons";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { keepValues } from "@/lib/client/keep-values";

export type ListState = { id: string; name: string; has: boolean };

const initial = { error: null as string | null, ok: false, at: 0, id: undefined as string | undefined };

/** Bookmark button: save an expert to one or more of the team's lists. */
export function SaveButton({
  expertId,
  expertName,
  lists,
  variant = "icon",
}: {
  expertId: string;
  expertName: string;
  lists: ListState[];
  variant?: "icon" | "full";
}) {
  const [open, setOpen] = useState(false);
  const [optimistic, setOptimistic] = useOptimistic(lists, (cur, change: { id: string; has: boolean }) =>
    cur.map((l) => (l.id === change.id ? { ...l, has: change.has } : l)),
  );
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const saved = optimistic.some((l) => l.has);

  const toggle = (l: ListState) =>
    start(async () => {
      setError(null);
      setOptimistic({ id: l.id, has: !l.has });
      const res = await toggleSaved({ shortlistId: l.id, expertId, add: !l.has });
      if (res.error) setError(res.error);
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={saved ? `Saved. Change lists for ${expertName}` : `Save ${expertName}`}
        aria-pressed={saved}
        className={cn(
          variant === "icon"
            ? "flex size-9 items-center justify-center rounded-full border border-line-strong hover:bg-canvas"
            : "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-5 text-[15px] font-semibold text-ink hover:bg-canvas",
          saved && "border-brand text-brand",
        )}
      >
        <BookmarkIcon className={variant === "icon" ? "size-5" : "size-5"} filled={saved} />
        {variant === "full" && (saved ? "Saved" : "Save")}
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} label={`Save ${expertName}`}>
        <div className="px-6 pt-6 pb-2">
          <h2 className="text-lg font-semibold text-ink">Save {expertName}</h2>
          <p className="mt-0.5 text-sm text-muted">Lists are shared with everyone in your team.</p>
        </div>
        <ul className="max-h-72 overflow-y-auto px-3">
          {optimistic.map((l) => (
            <li key={l.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 hover:bg-canvas">
                <input type="checkbox" checked={l.has} onChange={() => toggle(l)} className="size-5 accent-[#203FBE]" />
                <span className="text-[15px] text-ink">{l.name}</span>
              </label>
            </li>
          ))}
        </ul>
        <NewList expertId={expertId} first={optimistic.length === 0} />
        {error && (
          <p role="alert" className="px-6 pb-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="px-6 pt-2 pb-6">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-11 w-full rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Done
          </button>
        </div>
      </Dialog>
    </>
  );
}

function NewList({ expertId, first }: { expertId: string; first: boolean }) {
  const [state, action, pending] = useActionState(createShortlist, initial);
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (state.ok) setKey((k) => k + 1); // clear the field
  }, [state.ok, state.at]);

  return (
    <form key={key} onSubmit={keepValues(action)} className="flex flex-col gap-1.5 px-6 pt-3">
      <input type="hidden" name="expertId" value={expertId} />
      <label htmlFor={`new-list-${expertId}`} className="text-sm font-medium text-ink-2">
        {first ? "Create your first list" : "Or create a new list"}
      </label>
      <div className="flex gap-2">
        <input
          id={`new-list-${expertId}`}
          name="name"
          maxLength={80}
          required
          placeholder="e.g. FDP 2027"
          className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-3.5 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-brand px-4 text-[15px] font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
        >
          {pending && <Spinner />}
          Create
        </button>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
