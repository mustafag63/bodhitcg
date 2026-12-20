"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

const WARNING = "You have unsaved changes. Leave without saving?";

/** Warns before closing the tab or following a link while something is not saved yet. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href], [data-leaves-page]");
      if (!link || link.getAttribute("target") === "_blank" || event.metaKey || event.ctrlKey) return;
      if (!window.confirm(WARNING)) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        // Already answered, so the browser does not have to ask again.
        window.removeEventListener("beforeunload", onUnload);
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

export function SaveBar({
  dirty,
  saving,
  busyLabel,
  children,
}: {
  dirty: boolean;
  saving: boolean;
  busyLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 flex items-center gap-3 border-t bg-card px-4 py-3 md:bottom-0 md:mx-0 md:rounded-t-xl md:border-x md:px-6">
      <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
        {busyLabel ?? (dirty ? "Not saved yet" : "")}
      </p>
      {children}
      <Button type="submit" size="lg" disabled={saving || !!busyLabel || !dirty}>
        {saving ? "Saving..." : "Save"}
      </Button>
    </div>
  );
}
