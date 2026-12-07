"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isPersonalEmail, isValidEmail } from "@/lib/email-domains";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Turn on once the Google provider is configured in Supabase. */
const GOOGLE_SIGN_IN = true;

type Mode = "login" | "signup";
type Audience = "expert" | "institution";

const OTP_LENGTH = 6;

export function AuthForm({ mode, audience }: { mode: Mode; audience?: Audience }) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<null | "google" | "email" | "code">(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const next = mode === "signup" ? `/onboarding${audience ? `?as=${audience}` : ""}` : "/";
  const isInstitution = audience === "institution";

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function continueWithGoogle() {
    setError(null);
    setBusy("google");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setBusy(null);
      setError("Google sign-in could not start. Please try again.");
    }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);

    const value = email.trim().toLowerCase();
    if (!isValidEmail(value)) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "signup" && isInstitution && isPersonalEmail(value)) {
      setError("Please use your official institution email, not a personal address.");
      return;
    }

    setBusy("email");
    const { error } = await supabase.auth.signInWithOtp({
      email: value,
      options: {
        shouldCreateUser: mode === "signup",
        // The email holds a code and/or a link; the link lands here and finishes sign-in.
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setBusy(null);

    if (error) {
      const msg = error.message.toLowerCase();
      if (mode === "login" && msg.includes("signups not allowed")) {
        setError("We couldn't find an account with this email. Create one instead.");
      } else if (msg.includes("rate limit") || error.status === 429) {
        setError("Too many attempts. Please wait a minute and try again.");
      } else {
        setError("We couldn't send the code. Please try again.");
      }
      return;
    }

    setEmail(value);
    setCode("");
    setStep("code");
    setCooldown(30);
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (code.length !== OTP_LENGTH) {
      setError(`Enter the ${OTP_LENGTH}-digit code from your email.`);
      return;
    }
    setBusy("code");
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      setBusy(null);
      setError("That code is incorrect or has expired.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  if (step === "code") {
    return (
      <form onSubmit={verifyCode} className="flex flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-ink">Check your email</h2>
          <p className="text-[15px] leading-relaxed text-muted">
            We sent an email to <span className="font-semibold text-ink">{email}</span>. Enter the{" "}
            {OTP_LENGTH}-digit code from it, or just click the link in the email on this device.
          </p>
        </div>

        <Input
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={OTP_LENGTH}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
          error={error}
          className="h-14 text-center text-2xl font-semibold tracking-[0.5em]"
        />

        <Button type="submit" size="lg" fullWidth loading={busy === "code"}>
          {mode === "signup" ? "Verify and continue" : "Verify and sign in"}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setError(null);
            }}
            className="font-medium text-muted hover:text-ink"
          >
            Use a different email
          </button>
          <button
            type="button"
            disabled={cooldown > 0 || busy !== null}
            onClick={() => sendCode()}
            className="font-semibold text-brand disabled:font-medium disabled:text-subtle"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          {mode === "login"
            ? "Sign in to InEdX"
            : isInstitution
              ? "Register your institution"
              : "Join InEdX as an expert"}
        </h2>
        <p className="text-[15px] leading-relaxed text-muted">
          {mode === "login"
            ? "Welcome back. Choose how you'd like to sign in."
            : isInstitution
              ? "For universities, colleges and educational institutions. Use your official institution email."
              : "Share your industry experience with educational institutions."}
        </p>
      </div>

      {GOOGLE_SIGN_IN && (
        <>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        fullWidth
        onClick={continueWithGoogle}
        loading={busy === "google"}
        disabled={busy !== null}
      >
        {busy !== "google" && <GoogleIcon />}
        Continue with Google
      </Button>
      {isInstitution && mode === "signup" && (
        <p className="-mt-3 text-center text-xs text-muted">
          Google works only with your institution&apos;s Google Workspace account.
        </p>
      )}

      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-subtle">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

        </>
      )}

      <form onSubmit={sendCode} className="flex flex-col gap-4" noValidate>
        <Input
          label={isInstitution ? "Official email" : "Email"}
          type="email"
          autoComplete="email"
          placeholder={isInstitution ? "name@yourinstitution.edu.in" : "you@example.com"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Button type="submit" size="lg" fullWidth loading={busy === "email"} disabled={busy !== null}>
          Continue with email
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            New to InEdX?{" "}
            <Link href="/signup" className="font-semibold text-brand hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>

      {mode === "signup" && (
        <p className="text-center text-xs leading-relaxed text-subtle">
          By continuing you agree to the InEdX{" "}
          <a href="/terms" className="underline hover:text-muted">
            Terms
          </a>{" "}
          and{" "}
          <a href="/privacy" className="underline hover:text-muted">
            Privacy Policy
          </a>
          .
        </p>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
