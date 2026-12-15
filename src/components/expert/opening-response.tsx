"use client";

import { useActionState, useEffect, useState } from "react";
import { respondOpening, withdrawOpening, type ActionState } from "@/app/expert/actions";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";

const initial: ActionState = { error: null };

/** "I'm interested" box on an opening, for paid members. */
export function OpeningResponse({ id, note, respondedAt }: { id: string; note: string | null; respondedAt: string | null }) {
  const [state, action, pending] = useActionState(respondOpening, initial);
  const [editing, setEditing] = useState(false);
  const responded = respondedAt !== null;

  // Saved: back to the "You're interested" view.
  useEffect(() => {
    if (state.ok) setEditing(false);
  }, [state.ok, state.at]);

  if (responded && !editing) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="rounded-lg bg-success-soft px-4 py-3 text-[15px] text-ink">
          <span className="font-semibold">✓ You&apos;re interested.</span> The InEdX team has your profile and will contact you if you&apos;re shortlisted.
        </p>
        {note && <p className="rounded-lg bg-canvas px-3.5 py-2.5 text-sm whitespace-pre-line text-ink-2">{note}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" className="rounded-full" onClick={() => setEditing(true)}>
            Edit message
          </Button>
          <ConfirmButton action={withdrawOpening} fields={{ id }} label="Withdraw" confirm="Withdraw your interest?" body="The InEdX team will no longer see you as interested." danger />
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <Textarea
        name="note"
        label="Message to the InEdX team (optional)"
        maxLength={2000}
        defaultValue={note}
        placeholder="Your availability for the dates, relevant experience, and anything else they asked for."
        hint="Your InEdX profile, email and phone number are shared with the InEdX team."
      />
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-2">
        <Button type="submit" loading={pending} className="rounded-full px-6">
          {responded ? "Save message" : "I'm interested"}
        </Button>
        {responded && (
          <Button type="button" variant="ghost" className="rounded-full" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
