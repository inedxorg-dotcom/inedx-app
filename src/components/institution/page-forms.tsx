"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updateInstitutionPage, uploadLogo } from "@/app/institution/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppUI } from "@/components/app/app-ui";
import { InstitutionMark } from "@/components/institution/institution-search";
import { keepValues } from "@/lib/client/keep-values";

const initial = { error: null as string | null, ok: false, at: 0 };

export function LogoForm({ name, logo }: { name: string; logo: string | null }) {
  const [state, action, pending] = useActionState(uploadLogo, initial);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const ui = useAppUI();
  useEffect(() => {
    if (state.ok) ui.saved({ title: "Logo updated", message: "Your new logo shows on your institution page and on requests." });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  return (
    <form ref={form} action={action} className="flex items-center gap-4">
      <InstitutionMark name={name} src={preview ?? logo} size={72} />
      <div className="flex flex-col gap-1.5">
        <label className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-canvas">
          {pending ? "Uploading…" : logo ? "Change logo" : "Upload logo"}
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setPreview(URL.createObjectURL(f));
              form.current?.requestSubmit();
            }}
          />
        </label>
        <p className="text-sm text-muted">Square PNG, JPG or WebP, up to 1 MB.</p>
        {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      </div>
    </form>
  );
}

export function PageForm({ about, website, naac }: { about: string | null; website: string | null; naac: string | null }) {
  const [state, action, pending] = useActionState(updateInstitutionPage, initial);
  const ui = useAppUI();
  useEffect(() => {
    if (state.ok) ui.saved({ title: "Page updated", message: "Experts see these details on your requests and your public page." });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.at]);

  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-4">
      <Textarea
        label="About your institution"
        name="about"
        defaultValue={about}
        maxLength={2000}
        rows={6}
        placeholder="Programmes, students, strengths, and the kind of industry sessions you run."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Website" name="website" defaultValue={website ?? ""} inputMode="url" maxLength={300} placeholder="www.yourinstitution.edu.in" />
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          NAAC grade
          <select
            name="naac"
            defaultValue={naac ?? ""}
            className="h-11 rounded-lg border border-line-strong bg-white px-3 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
          >
            <option value="">Not shown</option>
            {["A++", "A+", "A", "B++", "B+", "B", "C"].map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
      </div>
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <div className="flex justify-end">
        <Button type="submit" loading={pending} className="min-w-28 rounded-full!">
          Save
        </Button>
      </div>
    </form>
  );
}
