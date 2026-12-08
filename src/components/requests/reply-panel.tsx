"use client";

import { useActionState, useEffect, useState } from "react";
import { respondRequest } from "@/app/expert/actions";
import { DECLINE_REASONS } from "@/lib/request-constants";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/dialog";
import { useAppUI } from "@/components/app/app-ui";
import { cn } from "@/lib/cn";
import { keepValues } from "@/lib/client/keep-values";

const initial = { error: null as string | null, ok: false, at: 0 };

/** Accept / Decline bar for an expert, pinned to the bottom on phones. */
export function ReplyPanel({ requestId, institution }: { requestId: string; institution: string }) {
  const [mode, setMode] = useState<"accept" | "decline" | null>(null);
  return (
    <>
      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:static lg:rounded-2xl lg:border lg:p-5">
        <p className="mb-3 hidden text-[15px] text-ink-2 lg:block">
          Reply to {institution}. Your phone and email are shared only if you accept.
        </p>
        <div className="mx-auto flex max-w-2xl gap-2 lg:max-w-none">
          <button
            type="button"
            onClick={() => setMode("decline")}
            className="h-11 flex-1 rounded-full border border-line-strong text-[15px] font-semibold text-ink-2 hover:bg-canvas lg:flex-none lg:px-6"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => setMode("accept")}
            className="h-11 flex-[2] rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover lg:flex-none lg:px-8"
          >
            Accept
          </button>
        </div>
      </div>
      <Sheet open={mode !== null} onClose={() => setMode(null)} title={mode === "accept" ? "Accept request" : "Decline request"}>
        {mode && <ReplyForm requestId={requestId} mode={mode} institution={institution} onDone={() => setMode(null)} onCancel={() => setMode(null)} />}
      </Sheet>
    </>
  );
}

function ReplyForm({
  requestId,
  mode,
  institution,
  onDone,
  onCancel,
}: {
  requestId: string;
  mode: "accept" | "decline";
  institution: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(respondRequest, initial);
  const [reason, setReason] = useState<string>("");
  const ui = useAppUI();

  useEffect(() => {
    if (!state.ok) return;
    onDone();
    ui.saved(
      mode === "accept"
        ? { title: "Request accepted", message: `We've told ${institution} and shared your contact details with them.`, celebrate: true }
        : { title: "Reply sent", message: `We've let ${institution} know. Thank you for replying.` },
    );
    // Only when a new successful result arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col">
      <SheetBody className="flex-1">
        <input type="hidden" name="id" value={requestId} />
        <input type="hidden" name="answer" value={mode} />
        {mode === "accept" ? (
          <>
            <p className="text-[15px] leading-relaxed text-ink-2">
              {institution} will see your phone number and email so you can agree the details directly. Any fee is agreed
              and paid between you and the institution.
            </p>
            <Textarea
              label="Message (optional)"
              name="message"
              maxLength={1000}
              rows={4}
              placeholder="e.g. Happy to do this. Could we talk about the outline this week?"
            />
          </>
        ) : (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[15px] text-ink-2">Let {institution} know why. It helps them plan.</legend>
              {DECLINE_REASONS.map((d) => (
                <label
                  key={d.key}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[15px]",
                    reason === d.key ? "border-brand bg-brand-soft/50 text-ink" : "border-line text-ink-2 hover:bg-canvas",
                  )}
                >
                  <input type="radio" name="reason" value={d.key} checked={reason === d.key} onChange={() => setReason(d.key)} className="size-5 accent-[#203FBE]" />
                  {d.label}
                </label>
              ))}
            </fieldset>
            <Textarea
              label={reason === "other" ? "Your reason *" : "Add a note (optional)"}
              name="note"
              maxLength={500}
              rows={3}
              placeholder={reason === "dates" ? "e.g. I'm free after 15 January." : "A short, polite note"}
            />
          </>
        )}
      </SheetBody>
      <SheetFooter>
        {state.error && (
          <p role="alert" className="w-full text-sm text-danger sm:w-auto sm:flex-1">
            {state.error}
          </p>
        )}
        <Button type="button" variant="ghost" onClick={onCancel} className="rounded-full!">
          Cancel
        </Button>
        <Button type="submit" loading={pending} disabled={mode === "decline" && !reason} className="min-w-28 rounded-full!">
          {mode === "accept" ? "Accept" : "Send reply"}
        </Button>
      </SheetFooter>
    </form>
  );
}
