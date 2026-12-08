"use client";

import { useActionState, useEffect, useState } from "react";
import { createShortlist } from "@/app/institution/actions";
import { Spinner } from "@/components/ui/button";
import { keepValues } from "@/lib/client/keep-values";

const initial = { error: null as string | null, ok: false, at: 0, id: undefined as string | undefined };

export function NewListForm() {
  const [state, action, pending] = useActionState(createShortlist, initial);
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (state.ok) setKey((k) => k + 1);
  }, [state.ok, state.at]);

  return (
    <form key={key} onSubmit={keepValues(action)} className="flex flex-col gap-2 surface p-4 sm:p-5">
      <label htmlFor="new-list" className="text-[15px] font-semibold text-ink">
        New list
      </label>
      <div className="flex gap-2">
        <input
          id="new-list"
          name="name"
          required
          maxLength={80}
          placeholder="e.g. Guest lectures, Semester 2"
          className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-3.5 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
        />
        <button disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
          {pending && <Spinner />}
          Create
        </button>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
    </form>
  );
}
