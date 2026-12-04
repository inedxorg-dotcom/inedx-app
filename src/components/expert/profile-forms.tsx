"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteItem,
  saveAvatar,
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
import { SaveBar } from "@/components/ui/save-bar";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = { error: null };
const v = (x: string | number | null | undefined) => (x == null ? "" : String(x));
const toMonth = (d: string | null | undefined) => (d ? d.slice(0, 7) : "");

// ---------------------------------------------------------------------
// Photo
// ---------------------------------------------------------------------
export function PhotoUpload({
  userId,
  name,
  email,
  avatarUrl,
}: {
  userId: string;
  name: string | null;
  email: string;
  avatarUrl: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > 2 * 1024 * 1024) return setError("The photo must be under 2 MB.");
    setBusy(true);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (upErr) {
      setBusy(false);
      return setError("Upload failed. Please try again.");
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const res = await saveAvatar(data.publicUrl);
    setBusy(false);
    if (res.error) return setError(res.error);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar name={name} email={email} src={avatarUrl} size={88} />
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()}>
            {avatarUrl ? "Change photo" : "Upload photo"}
          </Button>
        </div>
        <p className="text-sm text-muted">A clear, professional headshot. JPG or PNG, up to 2 MB.</p>
        {error && <p className="text-sm text-danger">{error}</p>}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Basics
// ---------------------------------------------------------------------
export function BasicsForm({ fullName, expert }: { fullName: string | null; expert: ExpertProfile }) {
  const [state, action, pending] = useActionState(saveBasics, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" name="full_name" defaultValue={v(fullName)} required maxLength={120} />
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
        rows={5}
        hint="Your experience, what you're known for, and what students gain from your sessions."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="LinkedIn profile" name="linkedin_url" defaultValue={v(expert.linkedin_url)} placeholder="linkedin.com/in/your-name" />
        <Input label="Website or portfolio" name="website_url" defaultValue={v(expert.website_url)} placeholder="Optional" />
      </div>
      <Input
        label="Phone (private)"
        name="phone"
        type="tel"
        defaultValue={v(expert.phone)}
        placeholder="+91 98765 43210"
        hint="Never shown on your profile. Shared only when you accept an introduction."
      />
      <SaveBar state={state} pending={pending} />
    </form>
  );
}

// ---------------------------------------------------------------------
// Teaching
// ---------------------------------------------------------------------
export function TeachingForm({ expert }: { expert: ExpertProfile }) {
  const [state, action, pending] = useActionState(saveTeaching, initial);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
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
        Fees are private and only used to match you with the right opportunities. You agree the final fee directly with the institution.
      </p>

      <SaveBar state={state} pending={pending} />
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
    <form action={action} className="flex flex-col gap-4">
      <TagInput name="skills" label="Skills" defaultValue={skills} max={50} placeholder="e.g. AWS, Kubernetes, Team leadership" />
      <SaveBar state={state} pending={pending} />
    </form>
  );
}

// ---------------------------------------------------------------------
// Public link
// ---------------------------------------------------------------------
export function LinkForm({ slug, isPublic, origin }: { slug: string; isPublic: boolean; origin: string }) {
  const [state, action, pending] = useActionState(saveLink, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className="text-sm font-medium text-ink-2">
          Your profile link
        </label>
        <div className="flex items-center overflow-hidden rounded-lg border border-line-strong bg-white focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
          <span className="shrink-0 border-r border-line bg-canvas px-3 py-2.5 text-[15px] text-muted">
            <span className="hidden sm:inline">{origin}</span>/e/
          </span>
          <input id="slug" name="slug" defaultValue={slug} maxLength={60} className="h-11 min-w-0 flex-1 px-3 text-[15px] focus:outline-none" />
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
      <SaveBar state={state} pending={pending} />
    </form>
  );
}

// ---------------------------------------------------------------------
// List sections (experience, education, certifications, highlights)
// ---------------------------------------------------------------------
type Field =
  | { name: string; label: string; kind: "text" | "month" | "year" | "url"; required?: boolean; placeholder?: string; max?: number; half?: boolean }
  | { name: string; label: string; kind: "textarea"; max: number }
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
    { name: "institution", label: "University / institution", kind: "text", required: true, max: 160 },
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
    { name: "organisation", label: "Organisation", kind: "text", max: 160 },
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

export function ItemSection({ section, items, addLabel }: { section: SectionKey; items: Row[]; addLabel: string }) {
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <div className="flex flex-col">
      {items.length === 0 && editing !== "new" && <p className="pb-4 text-[15px] text-muted">Nothing added yet.</p>}
      <ul className="flex flex-col">
        {items.map((item) => {
          const r = describe(section, item);
          return (
            <li key={item.id} className="border-b border-line py-4 first:pt-0">
              {editing === item.id ? (
                <ItemForm section={section} item={item} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{r.title}</p>
                    {r.subtitle && <p className="text-[15px] text-ink-2">{r.subtitle}</p>}
                    {r.meta && <p className="text-sm text-muted">{r.meta}</p>}
                    {r.body && <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-2">{r.body}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(item.id)}>
                      Edit
                    </Button>
                    <form action={deleteItem} onSubmit={(e) => !confirm("Remove this item?") && e.preventDefault()}>
                      <input type="hidden" name="section" value={section} />
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" variant="ghost" size="sm" className="text-danger hover:bg-danger-soft">
                        Remove
                      </Button>
                    </form>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {editing === "new" ? (
        <div className="pt-4">
          <ItemForm section={section} onDone={() => setEditing(null)} />
        </div>
      ) : (
        <div className="pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={() => setEditing("new")}>
            + {addLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

function ItemForm({ section, item, onDone }: { section: SectionKey; item?: Row; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveItem, initial);
  const [current, setCurrent] = useState(Boolean(item?.is_current));

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, state.at, onDone]);

  return (
    <form action={action} className="grid gap-4 rounded-card border border-line bg-canvas/60 p-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="id" value={item?.id ?? ""} />
      {SECTION_FIELDS[section].map((f) => {
        const value = item?.[f.name];
        if (f.kind === "checkbox") {
          return (
            <label key={f.name} className="flex items-center gap-2.5 text-[15px] text-ink-2 sm:col-span-2">
              <input
                type="checkbox"
                name={f.name}
                defaultChecked={Boolean(value)}
                onChange={(e) => setCurrent(e.target.checked)}
                className="size-4 accent-[#203FBE]"
              />
              {f.label}
            </label>
          );
        }
        if (f.kind === "textarea") {
          return (
            <div key={f.name} className="sm:col-span-2">
              <Textarea label={f.label} name={f.name} defaultValue={value as string | null} maxLength={f.max} rows={4} />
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
                className="h-11 rounded-lg border border-line-strong bg-white px-3 text-[15px] focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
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
        return (
          <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
            <Input
              label={f.label}
              name={f.name}
              type={f.kind === "month" ? "month" : "text"}
              inputMode={f.kind === "year" ? "numeric" : undefined}
              maxLength={f.kind === "year" ? 4 : f.max}
              placeholder={f.kind === "year" ? "YYYY" : f.placeholder}
              defaultValue={f.kind === "month" ? toMonth(value as string | null) : v(value as string | number | null)}
              disabled={disabled}
            />
          </div>
        );
      })}
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        {state.error && (
          <p role="alert" className="mr-auto text-sm text-danger">
            {state.error}
          </p>
        )}
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Save
        </Button>
      </div>
    </form>
  );
}
