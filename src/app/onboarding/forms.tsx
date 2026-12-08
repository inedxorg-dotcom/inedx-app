"use client";

import { useActionState } from "react";
import { becomeExpert, registerInstitution, suggestInstitution, type FormState } from "./actions";
import { InstitutionPicker, type DirectoryHit } from "@/components/institution/institution-search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { keepValues } from "@/lib/client/keep-values";

const initial: FormState = { error: null };

export function ExpertStart() {
  const [state, action, pending] = useActionState(async () => becomeExpert(), initial);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-3">
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Continue as an expert
      </Button>
    </form>
  );
}

export function InstitutionForm({ match = null }: { match?: DirectoryHit | null }) {
  const [state, action, pending] = useActionState(registerInstitution, initial);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-5" noValidate>
      <InstitutionPicker name="directoryId" label="Your institution" onSuggest={suggestInstitution} initial={match} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your designation" name="designation" required maxLength={120} placeholder="e.g. Dean, Industry Relations" />
        <Input label="Phone (optional)" name="phone" type="tel" inputMode="tel" maxLength={20} placeholder="+91 98765 43210" hint="Shared with an expert only after they accept your request." />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth loading={pending} className="rounded-full!">
        Continue
      </Button>
    </form>
  );
}
