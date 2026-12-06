"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";
import { Spinner } from "@/components/ui/button";

export type DirectoryHit = {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  kind: "university" | "college" | "institute";
  category: string | null;
  city: string | null;
  state: string | null;
  country: string;
  is_partner: boolean;
};

const KIND: Record<DirectoryHit["kind"], string> = { university: "University", college: "College", institute: "Institute" };

export function placeLine(h: Pick<DirectoryHit, "city" | "state" | "country">) {
  return [h.city, h.state && h.state !== h.city ? h.state : null, h.country !== "India" ? h.country : null]
    .filter(Boolean)
    .join(", ");
}

// Same query typed twice (or back-spaced to) is answered instantly.
const cache = new Map<string, DirectoryHit[]>();

/** Search-as-you-type over every institution in the directory. */
function useDirectorySearch(query: string, limit = 8) {
  const [hits, setHits] = useState<DirectoryHit[]>([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }
    const key = `${limit}:${q}`;
    const cached = cache.get(key);
    if (cached) {
      setHits(cached);
      setLoading(false);
      return;
    }
    const id = ++seq.current;
    setLoading(true);
    const t = setTimeout(async () => {
      const { data } = await createClient().rpc("search_directory", { p_q: q, p_limit: limit });
      if (id !== seq.current) return; // a newer search started
      const rows = (data ?? []) as DirectoryHit[];
      cache.set(key, rows);
      if (cache.size > 200) cache.delete(cache.keys().next().value!);
      setHits(rows);
      setLoading(false);
    }, 140);
    return () => clearTimeout(t);
  }, [query, limit]);

  return { hits, loading };
}

/** Keyboard + ARIA behaviour shared by both inputs. */
function useCombo<T>(items: T[], onPick: (item: T, index: number) => void) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  useEffect(() => setActive(items.length ? 0 : -1), [items]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && open && active >= 0 && items[active] !== undefined) {
      e.preventDefault();
      onPick(items[active], active);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };
  return { open, setOpen, active, setActive, onKeyDown };
}

function HitRow({ h, selected }: { h: DirectoryHit; selected?: boolean }) {
  return (
    <span className="flex min-w-0 items-start gap-3">
      <InstitutionMark name={h.name} className={cn("mt-0.5", selected && "ring-2 ring-brand")} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[15px] font-medium text-ink">{h.name}</span>
          {h.short_name && <span className="shrink-0 text-sm text-muted">({h.short_name})</span>}
        </span>
        <span className="block truncate text-sm text-muted">{[KIND[h.kind], placeLine(h)].filter(Boolean).join(" · ")}</span>
      </span>
    </span>
  );
}

/** Rounded square with the institution's initials (until it uploads a logo). */
export function InstitutionMark({ name, src, size = 36, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const letters =
    name
      .replace(/\(.*?\)/g, "")
      .split(/\s+/)
      .filter((w) => w && !/^(of|and|the|for|in|&)$/i.test(w))
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "I";
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" style={style} className={cn("shrink-0 rounded-lg border border-line bg-white object-contain", className)} />;
  }
  return (
    <span aria-hidden="true" style={style} className={cn("flex shrink-0 items-center justify-center rounded-lg bg-navy font-semibold text-white", className)}>
      {letters}
    </span>
  );
}

const ADD = { add: true } as const;

/**
 * Pick your institution at sign-up. Stores the chosen id in a hidden input.
 * "Can't find it?" lets people add theirs (it waits for review).
 */
export function InstitutionPicker({
  name,
  label = "Your institution",
  onSuggest,
  initial = null,
}: {
  name: string;
  label?: string;
  /** Pre-filled choice, e.g. matched from the person's email domain. */
  initial?: DirectoryHit | null;
  /** Adds a missing institution; returns the new entry. */
  onSuggest: (input: { name: string; city: string; state: string; website: string; kind: string }) => Promise<{ error: string | null; hit?: DirectoryHit }>;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<DirectoryHit | null>(initial);
  const [adding, setAdding] = useState(false);
  const { hits, loading } = useDirectorySearch(query);
  const items: (DirectoryHit | typeof ADD)[] = query.trim().length >= 2 && !loading ? [...hits, ADD] : hits;
  const input = useRef<HTMLInputElement>(null);

  const pick = (item: DirectoryHit | typeof ADD) => {
    if ("add" in item) {
      setAdding(true);
      combo.setOpen(false);
      return;
    }
    setPicked(item);
    combo.setOpen(false);
  };
  const combo = useCombo(items, pick);

  if (picked) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink-2">{label}</span>
        <input type="hidden" name={name} value={picked.id} />
        <div className="flex items-center gap-3 rounded-xl border border-brand bg-brand-soft/40 p-3 ring-4 ring-brand/10">
          <span className="min-w-0 flex-1">
            <HitRow h={picked} />
          </span>
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              setTimeout(() => input.current?.focus(), 0);
            }}
            className="h-9 shrink-0 rounded-full px-3 text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  if (adding) {
    return (
      <AddInstitution
        initialName={query}
        onCancel={() => setAdding(false)}
        onAdded={(h) => {
          setAdding(false);
          setPicked(h);
        }}
        onSuggest={onSuggest}
      />
    );
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      <div className="relative">
        <SearchGlyph />
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={combo.open && items.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={combo.open && combo.active >= 0 ? `${id}-opt-${combo.active}` : undefined}
          autoComplete="off"
          value={query}
          placeholder="Start typing, e.g. Christ University"
          onChange={(e) => {
            setQuery(e.target.value);
            combo.setOpen(true);
          }}
          onFocus={() => combo.setOpen(true)}
          onBlur={() => setTimeout(() => combo.setOpen(false), 150)}
          onKeyDown={combo.onKeyDown}
          className="h-12 w-full rounded-xl border border-line-strong bg-white pr-10 pl-10 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
        />
        {loading && <Spinner className="absolute top-1/2 right-3.5 -translate-y-1/2 text-subtle" />}
      </div>
      <p className="text-sm text-muted">Search by name, short name (like &ldquo;BMSCE&rdquo;) or city.</p>

      {combo.open && items.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="animate-pop absolute top-[4.6rem] right-0 left-0 z-20 max-h-80 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white py-1.5 shadow-xl"
        >
          {items.map((item, i) => (
            <li
              key={"add" in item ? "add" : item.id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={combo.active === i}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => combo.setActive(i)}
              onClick={() => pick(item)}
              className={cn("cursor-pointer px-3.5 py-2.5", combo.active === i && "bg-canvas", "add" in item && "border-t border-line")}
            >
              {"add" in item ? (
                <span className="flex items-center gap-3 text-[15px]">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-line-strong text-xl text-brand">+</span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-brand">Can&apos;t find yours? Add it</span>
                    <span className="block truncate text-sm text-muted">Add &ldquo;{query.trim()}&rdquo; as a new institution</span>
                  </span>
                </span>
              ) : (
                <HitRow h={item} />
              )}
            </li>
          ))}
        </ul>
      )}
      {combo.open && query.trim().length >= 2 && !loading && hits.length === 0 && (
        <p className="sr-only" role="status">
          No institutions found
        </p>
      )}
    </div>
  );
}

function AddInstitution({
  initialName,
  onCancel,
  onAdded,
  onSuggest,
}: {
  initialName: string;
  onCancel: () => void;
  onAdded: (h: DirectoryHit) => void;
  onSuggest: (input: { name: string; city: string; state: string; website: string; kind: string }) => Promise<{ error: string | null; hit?: DirectoryHit }>;
}) {
  const [v, setV] = useState({ name: initialName.trim(), city: "", state: "", website: "", kind: "college" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const field = "h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]";

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-canvas/60 p-4">
      <div>
        <p className="font-semibold text-ink">Add your institution</p>
        <p className="text-sm text-muted">Our team checks new institutions before they appear for everyone.</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
        Full name *
        <input value={v.name} onChange={set("name")} maxLength={200} autoFocus className={field} placeholder="e.g. Sri Vidya Institute of Management" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          City *
          <input value={v.city} onChange={set("city")} maxLength={80} className={field} placeholder="Bengaluru" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          State
          <input value={v.state} onChange={set("state")} maxLength={80} className={field} placeholder="Karnataka" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          Type
          <select value={v.kind} onChange={set("kind")} className={field}>
            <option value="college">College</option>
            <option value="university">University</option>
            <option value="institute">Institute / B-school</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-2">
          Website
          <input value={v.website} onChange={set("website")} maxLength={300} inputMode="url" className={field} placeholder="Optional" />
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-10 rounded-full px-4 text-[15px] font-semibold text-ink-2 hover:bg-white">
          Back to search
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await onSuggest(v);
              if (res.error || !res.hit) setError(res.error ?? "Something went wrong. Please try again.");
              else onAdded(res.hit);
            })
          }
          className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {pending && <Spinner />}
          Add institution
        </button>
      </div>
    </div>
  );
}

/**
 * A normal text field with institution suggestions (expert education, past sessions).
 * People can still type anything; picking a suggestion just fills the official name.
 */
export function InstitutionTextInput({
  name,
  label,
  defaultValue,
  required,
  maxLength,
  placeholder,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [typed, setTyped] = useState(""); // only search what the person types, not what we filled in
  const { hits } = useDirectorySearch(typed, 6);
  const combo = useCombo(hits, (h) => {
    setValue(h.name);
    setTyped("");
    combo.setOpen(false);
  });

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      <input
        id={id}
        name={name}
        role="combobox"
        aria-expanded={combo.open && hits.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={combo.open && combo.active >= 0 && hits.length ? `${id}-opt-${combo.active}` : undefined}
        autoComplete="off"
        required={required}
        maxLength={maxLength}
        placeholder={placeholder ?? "Start typing to search"}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setTyped(e.target.value);
          combo.setOpen(true);
        }}
        onBlur={() => setTimeout(() => combo.setOpen(false), 150)}
        onKeyDown={combo.onKeyDown}
        className="h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-base text-ink placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px]"
      />
      {combo.open && hits.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="animate-pop absolute top-[4.35rem] right-0 left-0 z-20 max-h-72 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white py-1.5 shadow-xl"
        >
          {hits.map((h, i) => (
            <li
              key={h.id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={combo.active === i}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => combo.setActive(i)}
              onClick={() => {
                setValue(h.name);
                setTyped("");
                combo.setOpen(false);
              }}
              className={cn("cursor-pointer px-3.5 py-2.5", combo.active === i && "bg-canvas")}
            >
              <HitRow h={h} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-subtle" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
