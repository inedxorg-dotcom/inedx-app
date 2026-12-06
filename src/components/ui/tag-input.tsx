"use client";

import { useId, useState } from "react";

/** Type and press Enter (or comma) to add. Submits as a JSON array in a hidden input. */
export function TagInput({
  name,
  label,
  defaultValue = [],
  placeholder,
  hint,
  max = 30,
}: {
  name: string;
  label: string;
  defaultValue?: string[];
  placeholder?: string;
  hint?: string;
  max?: number;
}) {
  const id = useId();
  const [tags, setTags] = useState<string[]>(defaultValue);
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setTags((t) => {
      const next = [...t];
      for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p);
      return next;
    });
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-line-strong bg-white px-2 py-1.5 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pr-1 pl-2.5 text-sm font-medium text-brand">
            {t}
            <button
              type="button"
              onClick={() => setTags((all) => all.filter((x) => x !== t))}
              className="flex size-5 items-center justify-center rounded-full hover:bg-brand/10"
              aria-label={`Remove ${t}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && tags.length) {
              setTags((t) => t.slice(0, -1));
            }
          }}
          onBlur={() => add(draft)}
          placeholder={tags.length >= max ? "" : placeholder}
          disabled={tags.length >= max}
          className="h-8 min-w-[140px] flex-1 bg-transparent px-1.5 text-base text-ink sm:text-[15px] placeholder:text-subtle focus:outline-none"
        />
      </div>
      <p className="text-sm text-muted">
        {hint ?? "Press Enter after each one."} {tags.length}/{max}
      </p>
      <input type="hidden" name={name} value={JSON.stringify(tags)} />
    </div>
  );
}
