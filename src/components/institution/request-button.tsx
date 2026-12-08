"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { sendRequest } from "@/app/institution/actions";
import { ENGAGEMENT_TYPES } from "@/lib/expert-constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, Sheet, SheetBody, SheetFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { Confetti } from "@/components/ui/confetti";
import { keepValues } from "@/lib/client/keep-values";

type Expert = {
  id: string;
  name: string;
  engagement_types: string[];
  delivery_modes: string[];
};

const initial = { error: null as string | null, ok: false, at: 0, id: undefined as string | undefined };

function todayIST() {
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** "Send request" button + the request form in a panel. */
export function RequestButton({
  expert,
  className,
  size = "md",
  label = "Send request",
  pendingRequestId,
}: {
  expert: Expert;
  className?: string;
  size?: "sm" | "md";
  label?: string;
  /** A request to this expert is already waiting: link to it instead. */
  pendingRequestId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);

  if (pendingRequestId) {
    return (
      <Link
        href={`/institution/requests/${pendingRequestId}`}
        className={cn(
          "inline-flex items-center justify-center rounded-full border border-line-strong font-semibold text-ink-2 hover:bg-canvas",
          size === "sm" ? "h-9 px-4 text-sm" : "h-11 px-5 text-[15px]",
          className,
        )}
      >
        Request sent
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover active:scale-[0.99]",
          size === "sm" ? "h-9 px-4 text-sm" : "h-11 px-5 text-[15px]",
          className,
        )}
      >
        {label}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Request ${expert.name}`} wide>
        <RequestForm
          expert={expert}
          onSent={(id) => {
            setOpen(false);
            setSentId(id);
          }}
          onCancel={() => setOpen(false)}
        />
      </Sheet>
      <Dialog open={sentId !== null} onClose={() => setSentId(null)} label="Request sent">
        <div role="status" className="relative flex flex-col items-center px-6 pt-8 pb-6 text-center">
          {sentId !== null && <Confetti pieces={28} />}
          <span className="flex size-16 items-center justify-center rounded-full bg-success-soft">
            <svg viewBox="0 0 24 24" className="size-9 text-success" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="animate-check" d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
          <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink">Request sent</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            We&apos;ve emailed {expert.name}. You&apos;ll get an email as soon as they reply.
          </p>
        </div>
        <div className="flex flex-col gap-2 px-6 pb-6">
          <button
            type="button"
            autoFocus
            onClick={() => setSentId(null)}
            className="h-11 rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Done
          </button>
          {sentId && (
            <Link
              href={`/institution/requests/${sentId}`}
              onClick={() => setSentId(null)}
              className="flex h-11 items-center justify-center rounded-full text-[15px] font-semibold text-brand hover:bg-brand-soft"
            >
              View request
            </Link>
          )}
        </div>
      </Dialog>
    </>
  );
}

function RequestForm({ expert, onSent, onCancel }: { expert: Expert; onSent: (id: string) => void; onCancel: () => void }) {
  const [state, action, pending] = useActionState(sendRequest, initial);
  const offered = ENGAGEMENT_TYPES.filter((t) => expert.engagement_types.includes(t.key));
  const others = ENGAGEMENT_TYPES.filter((t) => !expert.engagement_types.includes(t.key));
  const [mode, setMode] = useState<"online" | "in_person">(
    expert.delivery_modes.length === 1 ? (expert.delivery_modes[0] as "online" | "in_person") : "in_person",
  );

  useEffect(() => {
    if (state.ok && state.id) onSent(state.id);
    // Only when a new successful result arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  const select =
    "h-11 w-full rounded-lg border border-line-strong bg-white px-3 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]";

  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col" noValidate>
      <SheetBody className="flex-1">
        <input type="hidden" name="expertId" value={expert.id} />
        <p className="-mb-1 text-sm text-muted">* Required</p>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          What do you need? *
          <select name="type" defaultValue={offered[0]?.key ?? "guest_lecture"} className={select}>
            {offered.length > 0 && (
              <optgroup label={`${expert.name.split(" ")[0]} offers`}>
                {offered.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={offered.length ? "Other" : "Choose one"}>
              {others.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        <Input label="Topic *" name="topic" required maxLength={160} placeholder="e.g. AI in business decision-making" />
        <Textarea
          label="Details"
          name="details"
          maxLength={2000}
          rows={4}
          placeholder="What should students take away? Any outline or expectations?"
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium text-ink-2">Format *</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["in_person", "online"] as const).map((m) => (
              <label
                key={m}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border text-[15px] font-medium",
                  mode === m ? "border-brand bg-brand-soft text-brand ring-4 ring-brand/10" : "border-line-strong text-ink-2 hover:bg-canvas",
                )}
              >
                <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
                {m === "online" ? "Online" : "In person"}
              </label>
            ))}
          </div>
        </fieldset>
        {mode === "in_person" && <Input label="Where? *" name="location" maxLength={120} placeholder="Campus address or city" />}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Preferred date" name="date" type="date" min={todayIST()} />
          <Input label="Or describe the timing" name="dateNote" maxLength={120} placeholder="e.g. Any weekday in January" />
          <Input label="Duration" name="duration" maxLength={60} placeholder="e.g. 90 minutes, 2 days" />
          <Input label="Audience" name="audience" maxLength={120} placeholder="e.g. MBA 2nd year students" />
          <Input label="Audience size" name="audienceSize" inputMode="numeric" maxLength={6} placeholder="e.g. 120" />
          <Input
            label="Fee you're offering (₹)"
            name="fee"
            inputMode="numeric"
            maxLength={9}
            placeholder="Leave empty to discuss"
          />
        </div>

        <div className="rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed text-ink-2">
          Your phone and email are shared with {expert.name.split(" ")[0]} only if they accept. Any fee is agreed and
          paid directly between your institution and the expert. InEdX doesn&apos;t charge institutions.
        </div>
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
        <Button type="submit" loading={pending} className="min-w-32 rounded-full!">
          Send request
        </Button>
      </SheetFooter>
    </form>
  );
}
