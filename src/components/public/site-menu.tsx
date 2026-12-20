"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

type Group = { id: string; name: string; href: string; sets: { id: string; name: string; href: string }[] };
export type MenuEntry =
  | { id: string; label: string; href: string; external: boolean; groups?: undefined }
  | { id: string; label: string; groups: Group[] };

const ICON_BUTTON = "grid size-11 shrink-0 place-items-center hover:text-accent-on-ink";

function MenuLink({
  entry,
  className,
  onClick,
}: {
  entry: { label: string; href: string; external: boolean };
  className: string;
  onClick?: () => void;
}) {
  const t = useTranslations("Common");
  return entry.external ? (
    <a href={entry.href} target="_blank" rel="noopener" className={className} onClick={onClick}>
      {entry.label}
      <span className="sr-only"> ({t("newTab")})</span>
    </a>
  ) : (
    <Link href={entry.href} className={className} onClick={onClick}>
      {entry.label}
    </Link>
  );
}

/** Desktop menu. Sets opens a panel with every era and its sets. */
export function SiteMenu({ menu }: { menu: MenuEntry[] }) {
  const t = useTranslations("Header");
  const [open, setOpen] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(null);
      nav.current?.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "inline-flex h-16 items-center gap-1 px-2.5 font-semibold hover:text-accent-on-ink";

  return (
    <nav ref={nav} aria-label={t("mainMenu")} className="mr-auto hidden lg:block">
      <ul className="flex">
        {menu.map((entry) =>
          entry.groups ? (
            <li key={entry.id}>
              <button
                type="button"
                aria-expanded={open === entry.id}
                aria-controls={`menu-${entry.id}`}
                onClick={() => setOpen(open === entry.id ? null : entry.id)}
                className={item}
              >
                {entry.label}
                <Icon name="chevron" className={`size-4 transition-transform ${open === entry.id ? "rotate-180" : ""}`} />
              </button>
              <div
                id={`menu-${entry.id}`}
                hidden={open !== entry.id}
                className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-line bg-panel"
              >
                <ul className="mx-auto max-w-7xl columns-3 gap-8 px-6 py-8 xl:columns-4">
                  {entry.groups.map((group) => (
                    <li key={group.id} className="mb-6 break-inside-avoid">
                      <Link href={group.href} onClick={() => setOpen(null)} className="font-bold hover:text-accent-on-ink">
                        {group.name}
                      </Link>
                      <ul className="mt-1">
                        {group.sets.map((set) => (
                          <li key={set.id}>
                            <Link href={set.href} onClick={() => setOpen(null)} className="inline-block py-1 text-muted hover:text-snow hover:underline">
                              {set.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ) : (
            <li key={entry.id}>
              <MenuLink entry={entry} className={item} />
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

export function MobileMenu({ menu, closeLabel }: { menu: MenuEntry[]; closeLabel: string }) {
  const t = useTranslations("Header");
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const row = "flex min-h-14 w-full items-center display text-2xl";

  return (
    <>
      <button type="button" aria-label={t("openMenu")} className={`${ICON_BUTTON} lg:hidden`} onClick={() => dialog.current?.showModal()}>
        <Icon name="menu" />
      </button>
      <Dialog ref={dialog} label={t("mainMenu")} className="inset-y-0 left-0 h-dvh w-full max-w-sm overflow-y-auto bg-ink p-4 text-snow">
        <button type="button" aria-label={closeLabel} className={`${ICON_BUTTON} -ml-2 -mt-1`} onClick={close}>
          <Icon name="close" />
        </button>
        <nav aria-label={t("mainMenu")}>
          <ul className="mt-2 divide-y divide-line">
            {menu.map((entry) => (
              <li key={entry.id}>
                {entry.groups ? (
                  <details className="group">
                    <summary className={`${row} cursor-pointer list-none justify-between [&::-webkit-details-marker]:hidden`}>
                      {entry.label}
                      <Icon name="chevron" className="size-6 transition-transform group-open:rotate-180" />
                    </summary>
                    <ul className="pb-4">
                      {entry.groups.map((group) => (
                        <li key={group.id} className="pb-3">
                          <Link href={group.href} onClick={close} className="flex min-h-11 items-center font-bold">
                            {group.name}
                          </Link>
                          <ul className="border-l-2 border-accent-on-ink pl-4">
                            {group.sets.map((set) => (
                              <li key={set.id}>
                                <Link href={set.href} onClick={close} className="flex min-h-11 items-center text-muted">
                                  {set.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <MenuLink entry={entry} onClick={close} className={row} />
                )}
              </li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </>
  );
}

export function SearchButton({ closeLabel }: { closeLabel: string }) {
  const t = useTranslations("Header");
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" aria-label={t("search")} className={ICON_BUTTON} onClick={() => dialog.current?.showModal()}>
        <Icon name="search" />
      </button>
      <Dialog ref={dialog} label={t("searchLabel")} className="inset-x-0 top-0 w-full bg-ink p-4 text-snow">
        <form
          className="mx-auto flex max-w-3xl items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const q = String(new FormData(event.currentTarget).get("q")).trim();
            dialog.current?.close();
            router.push(q ? `/cards?q=${encodeURIComponent(q)}` : "/cards");
          }}
        >
          <input
            name="q"
            type="search"
            autoFocus
            maxLength={100}
            enterKeyHint="search"
            aria-label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            className="h-12 min-w-0 flex-1 rounded-lg bg-snow px-4 text-base text-ink placeholder:text-ink/65"
          />
          <button type="submit" aria-label={t("search")} className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-on-accent">
            <Icon name="search" />
          </button>
          <button type="button" aria-label={closeLabel} className={ICON_BUTTON} onClick={() => dialog.current?.close()}>
            <Icon name="close" />
          </button>
        </form>
      </Dialog>
    </>
  );
}
