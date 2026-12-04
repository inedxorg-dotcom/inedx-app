"use client";

import { useActionState } from "react";
import { becomeExpert, registerInstitution, type FormState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: FormState = { error: null };

export function ExpertStart() {
  const [state, action, pending] = useActionState(async () => becomeExpert(), initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Continue as an expert
      </Button>
    </form>
  );
}

export function InstitutionForm({ defaultName }: { defaultName?: string }) {
  const [state, action, pending] = useActionState(registerInstitution, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Input label="Institution name" name="name" required defaultValue={defaultName} placeholder="e.g. Sri Vidya Institute of Management" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="City" name="city" required placeholder="Bengaluru" />
        <Input label="Your designation" name="designation" required placeholder="Dean, Industry Relations" />
      </div>
      <Input label="Official website" name="website" placeholder="www.yourinstitution.edu.in" hint="Optional, but it speeds up verification." />
      {state.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth loading={pending}>
        Submit for verification
      </Button>
    </form>
  );
}
