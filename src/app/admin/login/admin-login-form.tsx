"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Step = "password" | "enroll" | "verify";

export function AdminLoginForm() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) {
      setBusy(false);
      setError("Email or password is incorrect.");
      return;
    }

    const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).single();
    if (!profile?.is_admin) {
      await supabase.auth.signOut();
      setBusy(false);
      setError("This account does not have admin access.");
      return;
    }

    const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
    if (fErr) {
      setBusy(false);
      setError("Could not load your security settings. Try again.");
      return;
    }

    const verified = factors.totp[0];
    if (verified) {
      setFactorId(verified.id);
      setStep("verify");
      setBusy(false);
      return;
    }

    // First admin login: remove half-finished setups, then enrol an authenticator app.
    for (const f of factors.all) {
      if (f.factor_type === "totp" && f.status === "unverified") {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
    }
    const { data: enrolled, error: eErr } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `InEdX admin ${Date.now()}`,
    });
    setBusy(false);
    if (eErr || !enrolled) {
      setError("Could not start authenticator setup. Try again.");
      return;
    }
    setFactorId(enrolled.id);
    setQr(enrolled.totp.qr_code);
    setSecret(enrolled.totp.secret);
    setStep("enroll");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (code.length !== 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setBusy(false);
      setError("That code didn't work. Check the time on your phone and try again.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  if (step === "password") {
    return (
      <form onSubmit={signIn} className="flex flex-col gap-4" noValidate>
        <Input label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error}
        />
        <Button type="submit" size="lg" fullWidth loading={busy}>
          Continue
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-5" noValidate>
      {step === "enroll" ? (
        <div className="flex flex-col gap-4">
          <p className="text-[15px] leading-relaxed text-ink-2">
            Admin accounts need a second step. Scan this code with Google Authenticator, Microsoft Authenticator or
            any authenticator app, then enter the 6-digit code it shows.
          </p>
          <div className="flex justify-center rounded-card border border-line bg-white p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for your authenticator app" width={180} height={180} />
          </div>
          <p className="text-center text-xs text-muted">
            Can&apos;t scan? Enter this key: <code className="break-all font-mono text-ink">{secret}</code>
          </p>
        </div>
      ) : (
        <p className="text-[15px] leading-relaxed text-ink-2">Enter the 6-digit code from your authenticator app.</p>
      )}

      <Input
        label="Authenticator code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        error={error}
        className="h-14 text-center text-2xl font-semibold tracking-[0.5em]"
      />
      <Button type="submit" size="lg" fullWidth loading={busy}>
        Verify
      </Button>
    </form>
  );
}
