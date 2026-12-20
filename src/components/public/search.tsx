"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import type { Suggestions } from "@/lib/search-types";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

const ICON_BUTTON = "grid size-11 shrink-0 place-items-center hover:text-accent-on-ink";
const LIST_ID = "search-suggestions";
const optionId = (index: number) => `${LIST_ID}-${index}`;

/** The search button, and the box that shows suggestions while typing. */
export function Search({ closeLabel }: { closeLabel: string }) {
  const t = useTranslations("Header");
  const locale = useLocale();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState<(Suggestions & { query: string }) | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);

  const query = text.trim();
  const longEnough = query.length >= 2;

  useEffect(() => {
    if (!longEnough) return;
    const request = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?${new URLSearchParams({ locale, q: query })}`, { signal: request.signal });
        if (!response.ok) throw new Error(String(response.status));
        setFound({ query, ...((await response.json()) as Suggestions) });
      } catch {
        // Without suggestions, searching with Enter still works.
        if (!request.signal.aborted) setFound(null);
      }
      if (!request.signal.aborted) setActive(-1);
    }, 250);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query, longEnough, locale]);

  const open = longEnough && !dismissed && found !== null;
  const { products, categories } = found ?? { products: [], categories: [] };
  const nothing = open && !products.length && !categories.length;
  // Sets first, then products, then "see all".
  const count = open ? categories.length + products.length + (nothing ? 0 : 1) : 0;
  const close = () => dialog.current?.close();
  const allHref = `/cards?q=${encodeURIComponent(query)}`;

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      // The first Escape closes the list, the next one the search box. The browser would first empty the text.
      event.preventDefault();
      if (!open) return close();
      setDismissed(true);
      setActive(-1);
      return;
    }
    if (!open) return;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && count) {
      event.preventDefault();
      // One step before the first option is the text box itself.
      const next = event.key === "ArrowDown" ? (active + 2) % (count + 1) - 1 : ((active + 1 + count) % (count + 1)) - 1;
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      document.getElementById(optionId(active))?.click();
    }
  }

  const option = (index: number) => ({
    id: optionId(index),
    role: "option",
    "aria-selected": index === active,
    tabIndex: -1,
    prefetch: false,
  });

  return (
    <>
      <button type="button" aria-label={t("search")} className={ICON_BUTTON} onClick={() => dialog.current?.showModal()}>
        <Icon name="search" />
      </button>
      <Dialog
        ref={dialog}
        label={t("searchLabel")}
        onClose={() => {
          setText("");
          setFound(null);
          setActive(-1);
        }}
        className="inset-x-0 top-0 w-full bg-ink py-4 text-snow"
      >
        <form
          className="mx-auto flex max-w-3xl items-center gap-2 px-4"
          onSubmit={(event) => {
            event.preventDefault();
            close();
            router.push(query ? allHref : "/cards");
          }}
        >
          <input
            ref={input}
            name="q"
            type="search"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            maxLength={100}
            enterKeyHint="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={LIST_ID}
            aria-activedescendant={active >= 0 && open ? optionId(active) : undefined}
            aria-label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setDismissed(false);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            className="h-12 min-w-0 flex-1 rounded-lg bg-snow scheme-light px-4 text-base text-ink placeholder:text-ink/65"
          />
          <button type="submit" aria-label={t("search")} className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-on-accent">
            <Icon name="search" />
          </button>
          <button type="button" aria-label={closeLabel} className={ICON_BUTTON} onClick={close}>
            <Icon name="close" />
          </button>
        </form>

        <p role="status" className={nothing ? "mx-auto max-w-3xl px-4 pb-2 pt-5 text-muted" : "sr-only"}>
          {nothing ? t("noSuggestions", { query: found!.query }) : open ? t("suggestionCount", { count: products.length }) : ""}
        </p>
        <div
          id={LIST_ID}
          role="listbox"
          aria-label={t("suggestions")}
          hidden={!count}
          // Every option is a link, so choosing one leaves this box.
          onClick={(event) => {
            if ((event.target as Element).closest("a")) close();
          }}
          // Scrolling the list puts the keyboard of a phone away, so all of it can be seen.
          onTouchMove={() => input.current?.blur()}
          className="mx-auto mt-3 max-h-[calc(100dvh-6rem)] max-w-3xl overflow-y-auto overscroll-contain border-t border-line sm:px-4"
        >
          {categories.length > 0 && (
            <div role="group" aria-label={t("suggestedSets")} className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-2">
              <span aria-hidden className="mr-1 text-sm text-muted">
                {t(categories.every((c) => c.isSet) ? "suggestedSets" : "suggestedCategories")}
              </span>
              {categories.map((category, i) => (
                <Link
                  key={category.href}
                  href={category.href}
                  {...option(i)}
                  className="inline-flex min-h-11 items-center rounded-lg border border-edge px-3 font-semibold hover:bg-panel aria-selected:bg-snow aria-selected:text-ink"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          )}
          {products.map((product, i) => (
            <Link
              key={product.href}
              href={product.href}
              {...option(categories.length + i)}
              className="flex items-center gap-3 px-4 py-2 hover:bg-panel aria-selected:bg-panel aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-accent-on-ink sm:px-2"
            >
              <span className="relative aspect-[63/88] w-11 shrink-0 overflow-hidden rounded-[3px] bg-panel">
                {product.image && (
                  <Image
                    src={product.image}
                    alt=""
                    fill
                    sizes="44px"
                    className={`${product.grade ? "object-contain" : "object-cover"} ${product.status === "sold" ? "opacity-45 grayscale" : ""}`}
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{product.name}</span>{" "}
                <span className="block truncate text-sm text-muted">{product.details}</span>{" "}
                {(product.grade || product.condition) && (
                  <span className={`mt-0.5 inline-block rounded px-1.5 text-xs font-bold ${product.grade ? "bg-snow text-ink" : "border border-edge"}`}>
                    {product.grade ?? product.condition}
                  </span>
                )}
              </span>{" "}
              {product.status === "available" ? (
                <span className="max-w-[7rem] shrink-0 text-right font-extrabold">{product.label}</span>
              ) : (
                <span className={`shrink-0 rounded px-2 py-0.5 text-sm font-bold ${product.status === "sold" ? "bg-snow text-ink" : "bg-accent text-on-accent"}`}>
                  {product.label}
                </span>
              )}
            </Link>
          ))}
          {count > 0 && (
            <Link
              href={allHref}
              {...option(count - 1)}
              className="flex min-h-12 items-center border-t border-line px-4 font-bold text-accent-on-ink hover:underline aria-selected:bg-panel aria-selected:underline sm:px-2"
            >
              <span className="truncate">{t("seeAll", { query })}</span>
            </Link>
          )}
        </div>
      </Dialog>
    </>
  );
}
