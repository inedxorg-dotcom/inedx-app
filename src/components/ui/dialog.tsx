"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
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

function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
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
      closeRef.current();
    },
    // The browser can close a dialog itself (e.g. Esc pressed twice): keep React state in sync.
    onClose: () => closeRef.current(),
    // Tap on the dark backdrop closes it.
    onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget) closeRef.current();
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
  const props = useModal(open, onClose);
  if (!open) return null;
  return (
    <dialog
      {...props}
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
          onClick={onClose}
          aria-label="Close"
          className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-canvas active:bg-line"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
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
