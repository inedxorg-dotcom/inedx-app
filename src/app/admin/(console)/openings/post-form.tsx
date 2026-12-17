"use client";

import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { OPENING_DISCLAIMER } from "@/lib/opening-format";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} className="self-start rounded-full px-6">
      {pending ? "Posting…" : "Post opening"}
    </Button>
  );
}

/** Admin → Openings: write an opening and send it to every paid expert. */
export function PostOpeningForm({ action, experts }: { action: (fd: FormData) => Promise<void>; experts: number }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).checked;
        const msg = email
          ? `Post this opening? Paid experts will see it in the app, and ${experts} paid expert${experts === 1 ? "" : "s"} will get it by email. Emails can't be taken back.`
          : "Post this opening? Paid experts will see it in the app (no email).";
        const f = e.currentTarget.elements;
        const hasEmail = (f.namedItem("contact_email") as HTMLInputElement).value.trim();
        const hasPhone = (f.namedItem("contact_phone") as HTMLInputElement).value.trim();
        if (!hasEmail && !hasPhone) {
          e.preventDefault();
          window.alert("Add a contact email or phone number (at least one).");
          return;
        }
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
        placeholder={"Paste the full requirement here: location, dates, fees, topics, what to share…"}
        hint="Line breaks are kept. Shown to every paid expert."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="contact_email" type="email" label="Contact email (optional)" maxLength={200} placeholder="hr@institution.edu" hint="Experts write here directly." />
        <Input name="contact_phone" type="tel" label="Contact phone (optional)" minLength={7} maxLength={40} placeholder="+91 98765 43210" hint="Give at least one: email, phone, or both." />
      </div>
      <p className="rounded-lg bg-canvas px-3.5 py-3 text-sm text-muted">
        Paid experts see only the contact you fill in, with this note: <span className="text-ink-2">&ldquo;{OPENING_DISCLAIMER}&rdquo;</span>
      </p>
      <label className="flex items-start gap-3 rounded-lg bg-canvas px-3.5 py-3 text-[15px] text-ink">
        <input type="checkbox" name="email" defaultChecked className="mt-1 size-4 accent-brand" />
        <span>
          <span className="font-semibold">Also email all {experts} paid experts</span>
          <span className="block text-sm text-muted">Only experts who have paid the ₹299 membership. Unpaid experts are not emailed.</span>
        </span>
      </label>
      <Submit />
    </form>
  );
}
