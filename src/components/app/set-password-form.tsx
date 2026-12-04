"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Lets a signed-in admin set or change the password used for the admin console. */
export function SetPasswordForm() {
  const supabase = useMemo(() => createClient(), []);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (password.length < 10) return setMsg({ ok: false, text: "Use at least 10 characters." });
    if (password !== confirm) return setMsg({ ok: false, text: "The two passwords don't match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message || "Couldn't save the password. Please try again." });
    setPassword("");
    setConfirm("");
    setMsg({ ok: true, text: "Password saved. Use it at the admin console sign-in." });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Input label="Confirm password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {msg && (
        <p role="status" className={msg.ok ? "rounded-lg bg-teal-soft px-3.5 py-2.5 text-sm text-teal-text" : "rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger"}>
          {msg.text}
        </p>
      )}
      <Button type="submit" loading={busy}>
        Save password
      </Button>
    </form>
  );
}
