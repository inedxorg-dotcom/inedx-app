"use client";

import { useActionState, useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteItem,
  saveAvatar,
  saveCover,
  saveBasics,
  saveItem,
  saveLink,
  saveSkills,
  saveTeaching,
  type ActionState,
  type SectionKey,
} from "@/app/expert/actions";
import { DELIVERY_MODES, ENGAGEMENT_TYPES, HIGHLIGHT_KINDS } from "@/lib/expert-constants";
import type { ExpertProfile } from "@/lib/expert";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonthYearInput } from "@/components/ui/month-year-input";
import { SaveBar } from "@/components/ui/save-bar";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";
import { SheetBody, SheetFooter } from "@/components/ui/dialog";
import { useAppUI } from "@/components/app/app-ui";
import { InstitutionTextInput } from "@/components/institution/institution-search";
import { EditPanel, PencilButton, PlusButton, useEdit, useEditPanel } from "@/components/expert/editable";
import { HeroCover } from "@/components/expert/profile-hero";
import { ImageCropper, renderCrop, type Crop } from "@/components/ui/image-cropper";
import { displayName } from "@/lib/names";
import { keepValues } from "@/lib/client/keep-values";

const initial: ActionState = { error: null };
const v = (x: string | number | null | undefined) => (x == null ? "" : String(x));
const toMonth = (d: string | null | undefined) => (d ? d.slice(0, 7) : "");

// ---------------------------------------------------------------------
// Photo and cover: choose → adjust → preview → save (like LinkedIn)
// ---------------------------------------------------------------------
type Who = { userId: string; name: string | null; email: string; avatarUrl: string | null; coverUrl: string | null };

export function PhotoUpload(p: Who) {
  return <PictureFlow kind="photo" {...p} />;
}

export function CoverUpload(p: Who) {
  return <PictureFlow kind="cover" {...p} />;
}

function PictureFlow({ kind, userId, name, email, avatarUrl, coverUrl }: Who & { kind: "photo" | "cover" }) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const edit = useEdit();
  const ui = useAppUI();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"start" | "adjust" | "preview">("start");
  const [src, setSrc] = useState<string | null>(null); // chosen picture
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null); // cropped picture
  const crop = useRef<{ c: Crop; img: HTMLImageElement } | null>(null);
  const [busy, setBusy] = useState<"apply" | "save" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isPhoto = kind === "photo";
  const current = isPhoto ? avatarUrl : coverUrl;
  const label = isPhoto ? "photo" : "cover";


  const onCrop = useCallback((c: Crop, img: HTMLImageElement) => {
    crop.current = { c, img };
  }, []);

  function choose(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Choose a picture (JPG, PNG or WebP).");
    if (file.size > 25 * 1024 * 1024) return setError("That picture is too large. Choose one under 25 MB.");
    // Free the memory of earlier previews.
    if (src) URL.revokeObjectURL(src);
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    setSrc(URL.createObjectURL(file));
    setStep("adjust");
  }

  async function apply() {
    if (!crop.current) return;
    setBusy("apply");
    try {
      const blob = await renderCrop(crop.current.img, crop.current.c, isPhoto ? 800 : 1600, isPhoto ? "circle" : "rect");
      if (result) URL.revokeObjectURL(result.url);
      setResult({ blob, url: URL.createObjectURL(blob) });
      setStep("preview");
    } catch {
      setError("We couldn't prepare that picture. Try another one.");
    }
    setBusy(null);
  }

  const finish = (msg: { title: string; message: string }) => {
    router.refresh();
    if (edit) edit.done(msg);
    else ui.saved(msg);
  };

  async function save() {
    if (!result) return;
    setError(null);
    setBusy("save");
    const path = `${userId}/${isPhoto ? "avatar" : "cover"}-${Date.now()}.jpg`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, result.blob, { contentType: "image/jpeg" });
    if (upErr) {
      setBusy(null);
      return setError("Upload failed. Check your connection and try again.");
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const res = isPhoto ? await saveAvatar(data.publicUrl) : await saveCover(data.publicUrl);
    setBusy(null);
    if (res.error) return setError(res.error);
    finish(isPhoto ? { title: "Photo updated", message: "Your new photo is on your profile." } : { title: "Cover updated", message: "Your new cover is on your profile." });
  }

  async function remove() {
    setError(null);
    setBusy("remove");
    const res = await saveCover(null);
    setBusy(null);
    if (res.error) return setError(res.error);
    finish({ title: "Cover removed", message: "Your profile shows the InEdX banner again." });
  }

  const picker = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) choose(f);
        e.target.value = "";
      }}
    />
  );
  const err = error && (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  );
  const ghost = "rounded-full!";

  if (step === "adjust" && src) {
    return (
      <>
        <SheetBody className="py-5">
          <p className="text-[15px] font-semibold text-ink">{isPhoto ? "Fit your face inside the circle" : "Position your cover"}</p>
          <ImageCropper src={src} aspect={isPhoto ? 1 : 4} shape={isPhoto ? "circle" : "rect"} onChange={onCrop} />
          {err}
          {picker}
        </SheetBody>
        <SheetFooter>
          <Button type="button" variant="ghost" onClick={() => inputRef.current?.click()} className={ghost}>
            Change {label}
          </Button>
          <Button type="button" loading={busy === "apply"} onClick={apply} className={ghost}>
            Apply
          </Button>
        </SheetFooter>
      </>
    );
  }

  if (step === "preview" && result) {
    return (
      <>
        <SheetBody className="py-5">
          <p className="text-[15px] font-semibold text-ink">This is how your profile will look</p>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <HeroCover src={isPhoto ? coverUrl : result.url} className="aspect-[4/1] w-full" />
            <div className="px-4 pb-4">
              <div className="relative z-10 -mt-[13%] w-fit rounded-full">
                <Avatar name={name} email={email} src={isPhoto ? result.url : avatarUrl} size={96} className="ring-4 ring-white" />
              </div>
              <p className="mt-2 text-lg font-bold tracking-tight text-ink">{displayName(name) ?? "Your name"}</p>
            </div>
          </div>
          {isPhoto && (
            <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
              <Avatar name={name} email={email} src={result.url} size={40} />
              <span className="text-sm text-muted">How you appear in search results and requests</span>
            </div>
          )}
          {err}
        </SheetBody>
        <SheetFooter>
          <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => setStep("adjust")} className={ghost}>
            Back to adjust
          </Button>
          <Button type="button" loading={busy === "save"} onClick={save} className={ghost}>
            {busy === "save" ? "Saving…" : `Save ${label}`}
          </Button>
        </SheetFooter>
      </>
    );
  }

  return (
    <>
      <SheetBody className={isPhoto ? "items-center py-8 text-center" : "py-6"}>
        {isPhoto ? (
          <Avatar name={name} email={email} src={avatarUrl} size={160} />
        ) : (
          <div className="overflow-hidden rounded-xl">
            <HeroCover src={coverUrl} className="aspect-[4/1] w-full" />
          </div>
        )}
        <p className={isPhoto ? "max-w-xs text-[15px] text-muted" : "text-[15px] text-muted"}>
          {isPhoto
            ? "A clear, friendly headshot helps institutions recognise you. You can adjust it before saving."
            : "A wide picture works best: you speaking at an event, your workplace, or a city skyline. You can adjust it before saving."}
        </p>
        {err}
        {picker}
      </SheetBody>
      <SheetFooter>
        {!isPhoto && current ? (
          <Button type="button" variant="ghost" loading={busy === "remove"} disabled={busy !== null} onClick={remove} className={ghost}>
            Remove
          </Button>
        ) : (
          edit && (
            <Button type="button" variant="ghost" onClick={edit.cancel} className={ghost}>
              Cancel
            </Button>
          )
        )}
        <Button type="button" onClick={() => inputRef.current?.click()} className={ghost}>
          {current ? `Choose a new ${label}` : `Upload ${label}`}
        </Button>
      </SheetFooter>
    </>
  );
}

// ---------------------------------------------------------------------
// Basics
// ---------------------------------------------------------------------
export function BasicsForm({
  fullName,
  expert,
  focus,
}: {
  fullName: string | null;
  expert: ExpertProfile;
  focus?: "about" | "links";
}) {
  const [state, action, pending] = useActionState(saveBasics, initial);
  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col" noValidate>
      <SheetBody className="flex-1">
      <p className="-mb-1 text-sm text-muted">* Required</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name *" name="full_name" defaultValue={v(fullName)} required maxLength={120} />
        <Input label="Industry" name="industry" defaultValue={v(expert.industry)} maxLength={80} placeholder="e.g. Information Technology" />
      </div>
      <Input
        label="Headline"
        name="headline"
        defaultValue={v(expert.headline)}
        maxLength={160}
        placeholder="e.g. Cloud Architect at Infosys · 15 years in enterprise IT"
        hint="The one line institutions see first."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Current job title" name="current_title" defaultValue={v(expert.current_title)} maxLength={120} />
        <Input label="Current company" name="current_company" defaultValue={v(expert.current_company)} maxLength={120} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="City" name="city" defaultValue={v(expert.city)} maxLength={80} placeholder="Bengaluru" />
        <Input label="State" name="state" defaultValue={v(expert.state)} maxLength={80} placeholder="Karnataka" />
        <Input label="Years of experience" name="years_experience" inputMode="numeric" defaultValue={v(expert.years_experience)} />
      </div>
      <Textarea
        label="About"
        name="about"
        defaultValue={expert.about}
        maxLength={3000}
        rows={6}
        autoFocus={focus === "about"}
        hint="Your experience, what you're known for, and what students gain from your sessions."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="LinkedIn profile" name="linkedin_url" defaultValue={v(expert.linkedin_url)} placeholder="linkedin.com/in/your-name" autoFocus={focus === "links"} />
        <Input label="Website or portfolio" name="website_url" defaultValue={v(expert.website_url)} placeholder="Optional" />
      </div>
      <Input
        label="Phone (private)"
        name="phone"
        type="tel"
        defaultValue={v(expert.phone)}
        placeholder="+91 98765 43210"
        hint="Only you can see this. It's never shown on your public profile."
      />
      </SheetBody>
      <SaveBar state={state} pending={pending} saved={{ title: "Profile updated", message: "Your intro and details are saved." }} />
    </form>
  );
}

// ---------------------------------------------------------------------
// Teaching
// ---------------------------------------------------------------------
export function TeachingForm({ expert }: { expert: ExpertProfile }) {
  const [state, action, pending] = useActionState(saveTeaching, initial);
  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col" noValidate>
      <SheetBody className="flex-1">
      <TagInput
        name="teaching_topics"
        label="Topics you can teach"
        defaultValue={expert.teaching_topics}
        max={30}
        placeholder="e.g. Cloud security fundamentals"
        hint="Specific topics institutions can book you for. Press Enter after each."
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-ink-2">What you&apos;re open to</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ENGAGEMENT_TYPES.map((t) => (
            <Check key={t.key} name="engagement_types" value={t.key} label={t.label} defaultChecked={expert.engagement_types.includes(t.key)} />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-ink-2">How you can deliver</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {DELIVERY_MODES.map((t) => (
            <Check key={t.key} name="delivery_modes" value={t.key} label={t.label} defaultChecked={expert.delivery_modes.includes(t.key)} />
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <TagInput name="travel_cities" label="Cities you can travel to" defaultValue={expert.travel_cities} max={30} placeholder="e.g. Mysuru" />
        <TagInput name="languages" label="Languages you teach in" defaultValue={expert.languages} max={15} placeholder="e.g. English" />
      </div>

      <Input
        label="Availability"
        name="availability"
        defaultValue={v(expert.availability)}
        maxLength={200}
        placeholder="e.g. Weekends, 2–3 sessions a month"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Usual fee per session, from (₹, private)" name="fee_min_inr" inputMode="numeric" defaultValue={v(expert.fee_min_inr)} placeholder="5000" />
        <Input label="Up to (₹, private)" name="fee_max_inr" inputMode="numeric" defaultValue={v(expert.fee_max_inr)} placeholder="15000" />
      </div>
      <p className="-mt-2 text-sm text-muted">
        Only you can see your fees. They&apos;re never shown on your public profile. You agree the final fee directly with the institution.
      </p>
      </SheetBody>
      <SaveBar state={state} pending={pending} saved={{ title: "Teaching details saved", message: "Your topics and availability are updated." }} />
    </form>
  );
}

function Check({ name, value, label, defaultChecked }: { name: string; value: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3.5 py-2.5 text-[15px] text-ink-2 has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-ink">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="size-4 accent-[#203FBE]" />
      {label}
    </label>
  );
}

// ---------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------
export function SkillsForm({ skills }: { skills: string[] }) {
  const [state, action, pending] = useActionState(saveSkills, initial);
  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col">
      <SheetBody className="flex-1">
        <TagInput name="skills" label="Skills" defaultValue={skills} max={50} placeholder="e.g. AWS, Kubernetes, Team leadership" />
      </SheetBody>
      <SaveBar state={state} pending={pending} saved={{ title: "Skills saved", message: "Your skills are updated." }} />
    </form>
  );
}

// ---------------------------------------------------------------------
// Public link
// ---------------------------------------------------------------------
export function LinkForm({ slug, isPublic, origin }: { slug: string; isPublic: boolean; origin: string }) {
  const [state, action, pending] = useActionState(saveLink, initial);
  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col" noValidate>
      <SheetBody className="flex-1">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className="text-sm font-medium text-ink-2">
          Your profile link
        </label>
        <div className="flex items-center overflow-hidden rounded-lg border border-line-strong bg-white focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
          <span className="shrink-0 border-r border-line bg-canvas px-3 py-2.5 text-[15px] text-muted">
            <span className="hidden sm:inline">{origin}</span>/e/
          </span>
          <input id="slug" name="slug" defaultValue={slug} maxLength={60} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="h-11 min-w-0 flex-1 px-3 text-base focus:outline-none sm:text-[15px]" />
        </div>
        <p className="text-sm text-muted">Letters, numbers and dashes. Share this on LinkedIn and in your email signature.</p>
      </div>
      <label className="flex items-start gap-3 text-[15px] text-ink-2">
        <input type="checkbox" name="is_public" defaultChecked={isPublic} className="mt-1 size-4 accent-[#203FBE]" />
        <span>
          Anyone with the link can view my profile
          <span className="block text-sm text-muted">Your email, phone and fees are never shown.</span>
        </span>
      </label>
      </SheetBody>
      <SaveBar state={state} pending={pending} saved={{ title: "Profile link saved", message: "Your link and visibility are updated." }} />
    </form>
  );
}

// ---------------------------------------------------------------------
// List sections (experience, education, certifications, highlights)
// ---------------------------------------------------------------------
type Field =
  | { name: string; label: string; kind: "text" | "month" | "year" | "url"; required?: boolean; placeholder?: string; max?: number; half?: boolean }
  | { name: string; label: string; kind: "textarea"; max: number }
  | { name: string; label: string; kind: "institution"; required?: boolean; max: number; placeholder?: string }
  | { name: string; label: string; kind: "checkbox" }
  | { name: string; label: string; kind: "select"; options: readonly { key: string; label: string }[]; half?: boolean };

const SECTION_FIELDS: Record<SectionKey, Field[]> = {
  experience: [
    { name: "title", label: "Job title", kind: "text", required: true, max: 120, half: true },
    { name: "company", label: "Company", kind: "text", required: true, max: 120, half: true },
    { name: "employment_type", label: "Employment type", kind: "text", max: 40, placeholder: "Full-time", half: true },
    { name: "location", label: "Location", kind: "text", max: 120, placeholder: "Bengaluru", half: true },
    { name: "start_date", label: "Start", kind: "month", half: true },
    { name: "end_date", label: "End", kind: "month", half: true },
    { name: "is_current", label: "I currently work here", kind: "checkbox" },
    { name: "description", label: "What you did", kind: "textarea", max: 2000 },
  ],
  education: [
    { name: "institution", label: "University / institution", kind: "institution", required: true, max: 160 },
    { name: "degree", label: "Degree", kind: "text", max: 120, placeholder: "B.Tech", half: true },
    { name: "field", label: "Field of study", kind: "text", max: 120, placeholder: "Computer Science", half: true },
    { name: "start_year", label: "Start year", kind: "year", half: true },
    { name: "end_year", label: "End year", kind: "year", half: true },
    { name: "grade", label: "Grade", kind: "text", max: 40, placeholder: "Optional", half: true },
  ],
  certification: [
    { name: "name", label: "Certification", kind: "text", required: true, max: 160 },
    { name: "issuer", label: "Issued by", kind: "text", max: 120, placeholder: "AWS", half: true },
    { name: "issued_on", label: "Issued", kind: "month", half: true },
    { name: "credential_url", label: "Credential link", kind: "url", placeholder: "Optional" },
  ],
  highlight: [
    { name: "kind", label: "Type", kind: "select", options: HIGHLIGHT_KINDS, half: true },
    { name: "happened_on", label: "When", kind: "month", half: true },
    { name: "title", label: "Title", kind: "text", required: true, max: 200, placeholder: "e.g. Guest lecture on DevOps at RVCE" },
    { name: "organisation", label: "Institution or organisation", kind: "institution", max: 160, placeholder: "e.g. Christ University" },
    { name: "url", label: "Link", kind: "url", placeholder: "Optional" },
    { name: "description", label: "Details", kind: "textarea", max: 1000 },
  ],
};

type Row = { id: string } & Record<string, unknown>;

const monthLabel = (d: unknown) =>
  typeof d === "string" && d
    ? new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })
    : null;
const join = (...parts: unknown[]) => parts.filter((p) => p != null && p !== "").join(" · ") || null;

function describe(section: SectionKey, i: Row): { title: string; subtitle?: string | null; meta?: string | null; body?: string | null } {
  switch (section) {
    case "experience": {
      const start = monthLabel(i.start_date);
      const end = i.is_current ? "Present" : monthLabel(i.end_date);
      return {
        title: String(i.title),
        subtitle: join(i.company, i.employment_type),
        meta: join(start || end ? `${start ?? "?"} – ${end ?? "?"}` : null, i.location),
        body: i.description as string | null,
      };
    }
    case "education":
      return {
        title: String(i.institution),
        subtitle: join(i.degree, i.field),
        meta: join(i.start_year || i.end_year ? `${i.start_year ?? ""} – ${i.end_year ?? ""}` : null, i.grade),
      };
    case "certification":
      return { title: String(i.name), subtitle: i.issuer as string | null, meta: monthLabel(i.issued_on) };
    case "highlight":
      return {
        title: String(i.title),
        subtitle: join(HIGHLIGHT_KINDS.find((k) => k.key === i.kind)?.label, i.organisation),
        meta: monthLabel(i.happened_on),
        body: i.description as string | null,
      };
  }
}

const SECTION_TEXT: Record<SectionKey, { title: string; one: string; description?: string; empty: string; icon: string }> = {
  experience: { title: "Experience", one: "experience", empty: "Add the roles that show your expertise.", icon: "M4 8h16v11H4zM9 8V5h6v3" },
  education: { title: "Education", one: "education", empty: "Add your degrees and where you studied.", icon: "M3 9l9-5 9 5-9 5zM7 11.5V16c3 2 7 2 10 0v-4.5" },
  certification: { title: "Certifications", one: "certification", empty: "Add certifications that back up your skills.", icon: "M12 3l2.5 2 3-.5.7 3 2.6 1.6-1.3 2.9 1.3 2.9-2.6 1.6-.7 3-3-.5L12 21l-2.5-2-3 .5-.7-3L3.2 15l1.3-2.9L3.2 9.1l2.6-1.6.7-3 3 .5z" },
  highlight: {
    title: "Highlights",
    one: "highlight",
    description: "Past sessions at institutions, talks, publications, awards and patents.",
    empty: "Proof of teaching matters to institutions. Add a past guest lecture, workshop or talk.",
    icon: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  },
};

/** A list section card (experience, education, certifications, highlights) with add and edit panels. */
export function ItemSection({ section, items }: { section: SectionKey; items: Row[] }) {
  const t = SECTION_TEXT[section];
  const { open, setOpen, edit } = useEditPanel(section);
  const [editing, setEditing] = useState<Row | null>(null);

  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };
  const openItem = (item: Row) => {
    setEditing(item);
    setOpen(true);
  };

  return (
    <section id={section} className="scroll-mt-20 surface px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1 py-1.5">
          <h2 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{t.title}</h2>
          {t.description && <p className="mt-0.5 text-sm text-muted">{t.description}</p>}
        </div>
        <PlusButton label={`Add ${t.one}`} onClick={openNew} />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 pt-2 pb-4">
          <p className="text-[15px] text-muted">{t.empty}</p>
          <button
            type="button"
            onClick={openNew}
            className="h-9 rounded-full border border-brand px-4 text-[15px] font-semibold text-brand hover:bg-brand-soft"
          >
            Add {t.one}
          </button>
        </div>
      ) : (
        <ul className="mt-1">
          {items.map((item) => {
            const r = describe(section, item);
            return (
              <li key={item.id} className="flex gap-3 border-t border-line py-4 first:border-0 first:pt-2">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-canvas text-subtle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                    <path d={t.icon} />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold leading-snug text-ink sm:text-base">{r.title}</p>
                  {r.subtitle && <p className="text-[15px] text-ink-2">{r.subtitle}</p>}
                  {r.meta && <p className="text-sm text-muted">{r.meta}</p>}
                  {r.body && <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-2">{r.body}</p>}
                </div>
                <PencilButton label={`Edit ${r.title}`} onClick={() => openItem(item)} className="-mt-2 -mr-2" />
              </li>
            );
          })}
        </ul>
      )}

      <EditPanel open={open} edit={edit} title={editing ? `Edit ${t.one}` : `Add ${t.one}`}>
        <ItemForm section={section} item={editing ?? undefined} />
      </EditPanel>
    </section>
  );
}

function ItemForm({ section, item }: { section: SectionKey; item?: Row }) {
  const [state, action, pending] = useActionState(saveItem, initial);
  const [current, setCurrent] = useState(Boolean(item?.is_current));
  const t = SECTION_TEXT[section];
  const noun = t.one.charAt(0).toUpperCase() + t.one.slice(1);

  return (
    <form onSubmit={keepValues(action)} className="flex min-h-full flex-col" noValidate>
      <SheetBody className="flex-1">
        <p className="-mb-1 text-sm text-muted">* Required</p>
        <input type="hidden" name="section" value={section} />
        <input type="hidden" name="id" value={item?.id ?? ""} />
        <div className="grid gap-4 sm:grid-cols-2">
          {SECTION_FIELDS[section].map((f) => {
            const value = item?.[f.name];
            const label = "required" in f && f.required ? `${f.label} *` : f.label;
            if (f.kind === "checkbox") {
              return (
                <label key={f.name} className="flex items-center gap-3 py-1 text-[15px] text-ink-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    name={f.name}
                    defaultChecked={Boolean(value)}
                    onChange={(e) => setCurrent(e.target.checked)}
                    className="size-5 accent-[#203FBE]"
                  />
                  {f.label}
                </label>
              );
            }
            if (f.kind === "textarea") {
              return (
                <div key={f.name} className="sm:col-span-2">
                  <Textarea label={f.label} name={f.name} defaultValue={value as string | null} maxLength={f.max} rows={5} />
                </div>
              );
            }
            if (f.kind === "institution") {
              return (
                <div key={f.name} className="sm:col-span-2">
                  <InstitutionTextInput
                    name={f.name}
                    label={label}
                    required={f.required}
                    maxLength={f.max}
                    placeholder={f.placeholder}
                    defaultValue={v(value as string | null)}
                  />
                </div>
              );
            }
            if (f.kind === "select") {
              return (
                <div key={f.name} className={f.half ? "flex flex-col gap-1.5" : "flex flex-col gap-1.5 sm:col-span-2"}>
                  <label htmlFor={`${section}-${f.name}`} className="text-sm font-medium text-ink-2">
                    {f.label}
                  </label>
                  <select
                    id={`${section}-${f.name}`}
                    name={f.name}
                    defaultValue={v(value as string) || f.options[0].key}
                    className="h-11 rounded-lg border border-line-strong bg-white px-3 text-base focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
                  >
                    {f.options.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }
            const disabled = section === "experience" && f.name === "end_date" && current;
            if (f.kind === "month") {
              return (
                <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
                  <MonthYearInput
                    label={label}
                    name={f.name}
                    defaultValue={toMonth(value as string | null)}
                    disabled={disabled}
                  />
                </div>
              );
            }
            return (
              <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
                <Input
                  label={label}
                  name={f.name}
                  type={f.kind === "url" ? "url" : "text"}
                  inputMode={f.kind === "year" ? "numeric" : f.kind === "url" ? "url" : undefined}
                  maxLength={f.kind === "year" ? 4 : f.max}
                  placeholder={f.kind === "year" ? "YYYY" : f.placeholder}
                  defaultValue={v(value as string | number | null)}
                  disabled={disabled}
                  className="w-full disabled:bg-canvas disabled:text-subtle"
                />
              </div>
            );
          })}
        </div>
      </SheetBody>
      <SaveBar
        state={state}
        pending={pending}
        saved={{ title: item ? `${noun} updated` : `${noun} added`, message: `Your ${t.title.toLowerCase()} section is updated.` }}
        extra={item ? <DeleteItem section={section} id={item.id} noun={t.one} /> : undefined}
      />
    </form>
  );
}

/** Two taps to delete, so nothing is removed by accident. */
function DeleteItem({ section, id, noun }: { section: SectionKey; id: string; noun: string }) {
  const edit = useEdit();
  const ui = useAppUI();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      loading={pending}
      onClick={() => {
        if (!confirming) return setConfirming(true);
        start(async () => {
          const fd = new FormData();
          fd.set("section", section);
          fd.set("id", id);
          await deleteItem(fd);
          const msg = { title: "Removed", message: `The ${noun} was removed from your profile.` };
          if (edit) edit.done(msg);
          else ui.saved(msg);
        });
      }}
      onBlur={() => setConfirming(false)}
      className="rounded-full! text-danger hover:bg-danger-soft"
    >
      {confirming ? "Tap again to delete" : "Delete"}
    </Button>
  );
}
