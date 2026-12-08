"use client";

import { startTransition } from "react";

/**
 * Submit handler for forms that use useActionState.
 * React clears every field after a form action runs, even when the save failed with an
 * error, so people lost everything they had typed. Submitting through this keeps the
 * fields as typed: on success the panel closes anyway; on an error they just fix the field.
 */
export function keepValues(dispatch: (form: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    let form: FormData;
    try {
      form = new FormData(e.currentTarget, submitter);
    } catch {
      form = new FormData(e.currentTarget);
      if (submitter instanceof HTMLButtonElement && submitter.name) form.append(submitter.name, submitter.value);
    }
    startTransition(() => dispatch(form));
  };
}
