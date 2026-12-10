"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Rules for a new admin password. Exported for tests. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Use both letters and numbers.";
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}

function friendly(code: string | undefined, message: string) {
  if (code === "same_password") return "That's your current password. Choose a new one.";
  if (code === "weak_password") return "That password is too easy to guess. Try a longer one.";
  if (code === "reauthentication_needed") return "For safety, sign out, sign in again, and then change your password.";
  return message || "Something went wrong. Please try again.";
}

export function ChangePasswordForm() {
  const supabase = useMemo(() => createClient(), []);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setDone(false);
    const problem = passwordProblem(password, confirm);
    if (problem) return setError(problem);
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(friendly((err as { code?: string }).code, err.message));
    setPassword("");
    setConfirm("");
    setDone(true);
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4" noValidate>
      {done && (
        <p role="status" className="rounded-lg bg-success-soft px-3.5 py-2.5 text-sm text-ink">
          ✓ Password changed. Use the new password next time you sign in to the admin console.
        </p>
      )}
      <Input
        label="New password"
        type={show ? "text" : "password"}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="At least 10 characters, with letters and numbers."
      />
      <Input
        label="Type it again"
        type={show ? "text" : "password"}
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={error}
      />
      <label className="flex items-center gap-2 text-sm text-ink-2">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4" />
        Show passwords
      </label>
      <div>
        <Button type="submit" loading={busy}>
          Save new password
        </Button>
      </div>
    </form>
  );
}
