"use client";

import { type RefObject, useEffect } from "react";

/** The browser's own dialog: it keeps focus inside, closes with Escape and hides the rest of the page. */
export function Dialog({
  ref,
  label,
  className = "",
  onClose,
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  label: string;
  className?: string;
  onClose?: () => void;
  children: React.ReactNode;
}) {
  // Visited pages stay alive in the background, so close before leaving one.
  useEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, [ref]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className={`fixed m-0 max-h-none max-w-none backdrop:bg-black/70 ${className}`}
    >
      {children}
    </dialog>
  );
}
