"use client";

import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} className="self-start rounded-full px-6">
      {pending ? "Posting…" : "Post opening"}
    </Button>
  );
}

/** Admin → Openings: write an opening and send it to every expert. */
export function PostOpeningForm({ action, experts }: { action: (fd: FormData) => Promise<void>; experts: number }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).checked;
        const msg = email
          ? `Post this opening? Every expert will see it in the app, and ${experts} expert${experts === 1 ? "" : "s"} will get it by email. Emails can't be taken back.`
          : "Post this opening? Every expert will see it in the app (no email).";
        if (!window.confirm(msg)) e.preventDefault();
      }}
      className="flex flex-col gap-4"
    >
      <Input name="title" label="Title" required minLength={3} maxLength={140} placeholder="Corporate Trainers, Bengaluru (Feb 2027)" hint="Shown in the app and as the email subject." />
      <Textarea
        name="body"
        label="Details"
        required
        minLength={10}
        maxLength={8000}
        className="min-h-80"
        placeholder={"Paste the full requirement here: location, dates, fees, topics, what to share, contact…"}
        hint="Line breaks are kept. Anything you put here (like a WhatsApp number) is shown to every expert."
      />
      <label className="flex items-start gap-3 rounded-lg bg-canvas px-3.5 py-3 text-[15px] text-ink">
        <input type="checkbox" name="email" defaultChecked className="mt-1 size-4 accent-brand" />
        <span>
          <span className="font-semibold">Also email all {experts} experts</span>
          <span className="block text-sm text-muted">Paid and unpaid. Unpaid experts are asked to activate their membership to respond.</span>
        </span>
      </label>
      <Submit />
    </form>
  );
}
