"use client";

import { useSyncExternalStore } from "react";
import { EDITOR_HINT } from "@/lib/auth/editor-hint";
import { Icon } from "./icons";

const isEditor = () => document.cookie.split("; ").includes(`${EDITOR_HINT}=1`);
const never = () => () => {};

/** Only the owner sees these. The pages stay the same for everyone, so they can be cached. */
const useEditor = () => useSyncExternalStore(never, isEditor, () => false);

const CHIP = "inline-flex min-h-9 items-center rounded-md border border-ink bg-snow px-3 text-sm font-bold text-ink hover:bg-accent hover:text-on-accent";

// The admin is in English, and so are the buttons that lead to it.
export function EditLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  if (!useEditor()) return null;
  return <a href={href} lang="en" className={`${CHIP} ${className}`}>{label}</a>;
}

/** The way in for the owner: barely visible on purpose, until it is hovered or focused. */
export function AdminLock() {
  if (useEditor()) return null;
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- the admin has its own layout, so the page loads anyway
    <a href="/admin/login" rel="nofollow" lang="en" aria-label="Admin" className="ml-auto grid size-6 shrink-0 place-items-center text-edge/50 hover:text-snow focus-visible:text-snow">
      <Icon name="lock" className="size-3" />
    </a>
  );
}

// Plain links: the admin is a separate part with its own layout, so the page loads anyway.
const BAR = [["/admin", "Admin"], ["/admin/menu", "Edit menu"], ["/admin/footer", "Edit footer"]];

export function EditorBar() {
  if (!useEditor()) return null;
  return (
    <aside lang="en" aria-label="Admin" className="flex flex-wrap items-center gap-2 bg-panel px-4 py-2 text-sm text-snow sm:px-6">
      {BAR.map(([href, label]) => <a key={href} href={href} className={CHIP}>{label}</a>)}
      <span className="text-muted">Only you see these buttons.</span>
    </aside>
  );
}
