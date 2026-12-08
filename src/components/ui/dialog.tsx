"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** Locks page scrolling while any dialog is open (counts nested dialogs). */
let locks = 0;
function lockScroll() {
  locks += 1;
  document.documentElement.style.overflow = "hidden";
}
function unlockScroll() {
  locks = Math.max(0, locks - 1);
  if (locks === 0) document.documentElement.style.overflow = "";
}

/**
 * `onRequestClose` runs for Esc and a tap on the backdrop (it may ask first);
 * `onClose` runs when the browser has already closed the dialog.
 */
function useModal(open: boolean, onClose: () => void, onRequestClose: () => void = onClose) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  const requestRef = useRef(onRequestClose);
  // Where the press started: dragging a text selection out of a field must not close the panel.
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    closeRef.current = onClose;
    requestRef.current = onRequestClose;
  });

  // Layout effect: open as a modal before the first paint, so it never flashes in the page.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    lockScroll();
    return () => {
      if (d.open) d.close();
      unlockScroll();
    };
  }, [open]);

  const props = {
    ref,
    // Esc key: let React state close it so everything stays in sync.
    onCancel: (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      requestRef.current();
    },
    // The browser can close a dialog itself (e.g. Esc pressed twice): keep React state in sync.
    onClose: (e: React.SyntheticEvent) => {
      e.stopPropagation();
      closeRef.current();
    },
    onPointerDown: (e: React.PointerEvent<HTMLDialogElement>) => {
      downOnBackdrop.current = e.target === e.currentTarget;
    },
    // Tap on the dark backdrop closes it (only when the press also started there).
    onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget && downOnBackdrop.current) requestRef.current();
      downOnBackdrop.current = false;
    },
  };
  return props;
}

/**
 * Edit panel. Full screen on phones (like a native app screen), a centred card on larger screens.
 * Children mount only while open, so forms always start from the latest saved values.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  // Typed something? Then Esc, the X and a tap outside ask before throwing it away.
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!open) {
      setDirty(false);
      setAsking(false);
    }
  }, [open]);
  const requestClose = () => (dirty ? setAsking(true) : onClose());
  const props = useModal(open, onClose, requestClose);
  if (!open) return null;
  return (
    <dialog
      {...props}
      onInput={() => setDirty(true)}
      onChange={() => setDirty(true)}
      aria-label={title}
      className={cn(
        "animate-sheet m-0 flex h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-white p-0 text-ink",
        "sm:m-auto sm:h-auto sm:max-h-[88dvh] sm:rounded-2xl sm:shadow-2xl",
        wide ? "sm:max-w-2xl" : "sm:max-w-xl",
      )}
    >
      <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-line pr-2 pl-4 pt-[env(safe-area-inset-top)] sm:min-h-16 sm:pl-6 sm:pt-0">
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close"
          className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      <Dialog open={asking} onClose={() => setAsking(false)} label="Discard changes?">
        <div className="flex flex-col gap-2 p-6">
          <h3 className="text-lg font-semibold">Discard your changes?</h3>
          <p className="text-[15px] text-muted">What you typed in this panel hasn&apos;t been saved yet.</p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setAsking(false)}
              className="h-11 rounded-full bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Keep editing
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-full px-4 text-[15px] font-semibold text-danger hover:bg-danger-soft"
            >
              Discard
            </button>
          </div>
        </div>
      </Dialog>
    </dialog>
  );
}

/** Small centred dialog for confirmations and messages. */
export function Dialog({
  open,
  onClose,
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  const props = useModal(open, onClose);
  if (!open) return null;
  return (
    <dialog
      {...props}
      aria-label={label}
      className={cn("animate-pop m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-0 text-ink shadow-2xl", className)}
    >
      {children}
    </dialog>
  );
}

/** Body + sticky footer layout for forms inside a Sheet. */
export function SheetBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-5 px-4 py-5 sm:px-6", className)}>{children}</div>;
}

export function SheetFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-3">
      {children}
    </div>
  );
}
