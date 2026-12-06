"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/dialog";
import { useEdit } from "@/components/expert/editable";
import { useAppUI } from "@/components/app/app-ui";
import type { ActionState } from "@/app/expert/actions";

type SavedMsg = { title?: string; message?: string };

/**
 * Save / Cancel footer for a form using useActionState.
 * When the save succeeds it closes the edit panel and shows the "Changes saved" dialog.
 */
export function SaveBar({
  state,
  pending,
  label = "Save",
  saved,
  extra,
}: {
  state: ActionState;
  pending: boolean;
  label?: string;
  saved?: SavedMsg;
  /** Optional control on the left, e.g. Delete. */
  extra?: React.ReactNode;
}) {
  const edit = useEdit();
  const ui = useAppUI();
  const msg = useRef(saved);
  useEffect(() => {
    msg.current = saved;
  });

  useEffect(() => {
    if (!state.ok) return;
    if (edit) edit.done(msg.current);
    else ui.saved(msg.current);
    // Only when a new successful result arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  return (
    <SheetFooter>
      {state.error && (
        <p role="alert" className="w-full text-sm text-danger sm:order-none sm:w-auto sm:flex-1">
          {state.error}
        </p>
      )}
      {extra && <div className="mr-auto">{extra}</div>}
      {edit && (
        <Button type="button" variant="ghost" onClick={edit.cancel} className="rounded-full!">
          Cancel
        </Button>
      )}
      <Button type="submit" loading={pending} className="min-w-24 rounded-full!">
        {label}
      </Button>
    </SheetFooter>
  );
}
