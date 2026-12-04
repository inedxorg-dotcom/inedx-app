"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/app/expert/actions";

/** Save button + "Saved" / error message for a form using useActionState. */
export function SaveBar({ state, pending, label = "Save" }: { state: ActionState; pending: boolean; label?: string }) {
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (!state.ok) return;
    setShowSaved(true);
    const t = setTimeout(() => setShowSaved(false), 2500);
    return () => clearTimeout(t);
  }, [state.ok, state.at]);

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
      {state.error && (
        <p role="alert" className="mr-auto text-sm text-danger">
          {state.error}
        </p>
      )}
      {showSaved && !pending && (
        <p role="status" className="text-sm font-medium text-success">
          Saved
        </p>
      )}
      <Button type="submit" loading={pending}>
        {label}
      </Button>
    </div>
  );
}
