"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { applyResumeDraft, processResume, skipSetup } from "@/app/expert/actions";
import { createClient } from "@/lib/supabase/client";
import { Button, Spinner } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

const STEPS = ["Uploading your file", "Reading your experience", "Picking out skills and topics", "Preparing your profile"];

export function ResumeUpload({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // The last uploaded file, so "Try again" doesn't need a new upload.
  const [lastPath, setLastPath] = useState<string | null>(null);
  const busy = step >= 0;

  useEffect(() => {
    if (step < 1 || step >= STEPS.length - 1) return;
    const t = setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4000);
    return () => clearTimeout(t);
  }, [step]);

  async function handle(file: File) {
    setError(null);
    const ext = TYPES[file.type] ?? (file.name.toLowerCase().endsWith(".docx") ? "docx" : file.name.toLowerCase().endsWith(".pdf") ? "pdf" : null);
    if (!ext) return setError("Please upload a PDF or Word (.docx) file.");
    if (file.size > 5 * 1024 * 1024) return setError("The file must be under 5 MB.");

    setStep(0);
    const path = `${userId}/resume-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("resumes").upload(path, file, {
      contentType: ext === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    if (upErr) {
      setStep(-1);
      return setError("Upload failed. Please try again.");
    }

    setLastPath(path);
    await read(path);
  }

  async function read(path: string) {
    setError(null);
    setStep(1);
    try {
      const res = await processResume(path);
      if (res.error) {
        setStep(-1);
        return setError(res.error);
      }
      router.refresh();
    } catch {
      // Network drop or the server took too long: never leave the spinner running.
      setStep(-1);
      setError("This took too long or your connection dropped. Press “Try again”.");
    }
  }

  if (busy) {
    return (
      <div className="flex flex-col gap-4 rounded-card border border-line bg-white p-6" aria-live="polite">
        <p className="font-semibold text-ink">Reading your resume. This takes about 20 seconds.</p>
        <ol className="flex flex-col gap-3">
          {STEPS.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-3 text-[15px]", i <= step ? "text-ink" : "text-subtle")}>
              {i < step ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-teal text-xs text-white">✓</span>
              ) : i === step ? (
                <Spinner className="size-5 text-brand" />
              ) : (
                <span className="size-5 rounded-full border border-line-strong" />
              )}
              {s}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handle(f);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging ? "border-brand bg-brand-soft" : "border-line-strong bg-white hover:border-brand hover:bg-brand-soft/40",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-base font-semibold text-ink">Upload your resume</span>
        <span className="text-sm text-muted">PDF or Word (.docx), up to 5 MB. Drag it here or click to choose.</span>
      </button>
      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger sm:flex-row sm:items-center sm:justify-between">
          <p>{error}</p>
          {lastPath && (
            <button
              type="button"
              onClick={() => read(lastPath)}
              className="h-9 shrink-0 rounded-full bg-white px-4 text-sm font-semibold text-ink ring-1 ring-line-strong hover:bg-canvas"
            >
              Try again
            </button>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handle(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function ApplyDraftButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button
        size="lg"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const res = await applyResumeDraft();
          if (res.error) {
            setBusy(false);
            setError(res.error);
            return;
          }
          router.push("/expert/profile?filled=1");
        }}
      >
        Looks good, add to my profile
      </Button>
    </div>
  );
}

/** "I'll fill it in myself": marks setup done, then opens the profile editor. */
export function SkipSetupButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = await skipSetup();
            if (res?.error) throw new Error(res.error);
            window.location.assign("/expert/profile");
          } catch {
            setBusy(false);
            setError("Something went wrong. Please try again.");
          }
        }}
        className="inline-flex items-center gap-2 text-[15px] font-semibold text-brand hover:underline disabled:opacity-60"
      >
        {busy && <Spinner className="size-4" />}
        I&apos;ll fill it in myself
      </button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </>
  );
}
