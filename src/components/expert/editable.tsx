"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Sheet } from "@/components/ui/dialog";
import { useAppUI } from "@/components/app/app-ui";
import { cn } from "@/lib/cn";

type SavedMsg = { title?: string; message?: string };
type Edit = { done: (msg?: SavedMsg) => void; cancel: () => void };

const EditCtx = createContext<Edit | null>(null);

/** Inside an edit panel: close it and show the "saved" confirmation. */
export function useEdit(): Edit | null {
  return useContext(EditCtx);
}

/**
 * Opens an edit panel. If the page URL ends with #anchor (e.g. a "Add your photo" link),
 * the panel opens straight away.
 */
export function useEditPanel(anchor?: string) {
  const ui = useAppUI();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!anchor) return;
    const check = () => {
      if (window.location.hash === `#${anchor}`) {
        setOpen(true);
        // Clear the hash so a refresh doesn't reopen it.
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [anchor]);

  const cancel = useCallback(() => setOpen(false), []);
  const done = useCallback(
    (msg?: SavedMsg) => {
      setOpen(false);
      ui.saved(msg);
    },
    [ui],
  );
  const edit = useMemo<Edit>(() => ({ done, cancel }), [done, cancel]);
  return { open, setOpen, edit };
}

export function EditPanel({
  open,
  edit,
  title,
  wide,
  children,
}: {
  open: boolean;
  edit: Edit;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onClose={edit.cancel} title={title} wide={wide}>
      <EditCtx.Provider value={edit}>{children}</EditCtx.Provider>
    </Sheet>
  );
}

export function PencilButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line", className)}
    >
      <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
        <path d="m13.5 6.5 4 4" />
      </svg>
    </button>
  );
}

export function PlusButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line"
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}

/** A profile section card: title, pencil, read-only content; the pencil opens `editor` in a panel. */
export function EditableCard({
  id,
  title,
  description,
  editTitle,
  editor,
  empty = false,
  emptyText,
  emptyCta,
  wide,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  editTitle?: string;
  editor: React.ReactNode;
  empty?: boolean;
  emptyText?: string;
  emptyCta?: string;
  wide?: boolean;
  children?: React.ReactNode;
}) {
  const { open, setOpen, edit } = useEditPanel(id);
  return (
    <section id={id} className="scroll-mt-20 rounded-2xl border border-line bg-white px-4 pt-3 pb-5 sm:px-6 sm:pt-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 py-1.5">
          <h2 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        <PencilButton label={`Edit ${title.toLowerCase()}`} onClick={() => setOpen(true)} className="-mr-2" />
      </div>
      <div className="mt-2">
        {empty ? (
          <div className="flex flex-col items-start gap-3">
            {emptyText && <p className="text-[15px] text-muted">{emptyText}</p>}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="h-9 rounded-full border border-brand px-4 text-[15px] font-semibold text-brand hover:bg-brand-soft"
            >
              {emptyCta ?? "Add"}
            </button>
          </div>
        ) : (
          children
        )}
      </div>
      <EditPanel open={open} edit={edit} title={editTitle ?? `Edit ${title.toLowerCase()}`} wide={wide}>
        {editor}
      </EditPanel>
    </section>
  );
}

/** Any button that opens an editor (used for the intro pencil, the photo and "Make public"). */
export function EditTrigger({
  anchor,
  title,
  editor,
  className,
  label,
  children,
}: {
  anchor?: string;
  title: string;
  editor: React.ReactNode;
  className?: string;
  label?: string;
  children: React.ReactNode;
}) {
  const { open, setOpen, edit } = useEditPanel(anchor);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} title={label} className={className}>
        {children}
      </button>
      <EditPanel open={open} edit={edit} title={title}>
        {editor}
      </EditPanel>
    </>
  );
}
