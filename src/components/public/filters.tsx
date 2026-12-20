"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

type Choice = { value: string; label: string };
export type FilterGroup = { name: string; label: string; options: Choice[]; open?: boolean };
type PanelProps = { groups: FilterGroup[]; categories: Choice[]; count: number };

function useFilters() {
  const router = useRouter();
  const params = useSearchParams();

  function update(change: (next: URLSearchParams) => void) {
    // The address bar is read directly, so two quick taps both count.
    const next = new URLSearchParams(window.location.search);
    change(next);
    next.delete("page");
    const query = next.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    router.replace(query ? `/cards?${query}` : "/cards", { scroll: false });
  }

  return {
    params,
    toggle: (name: string, value: string) =>
      update((next) => {
        const rest = next.getAll(name).filter((v) => v !== value);
        const wasOn = rest.length < next.getAll(name).length;
        next.delete(name);
        for (const v of wasOn ? rest : [...rest, value]) next.append(name, v);
      }),
    set: (name: string, value: string) => update((next) => (value ? next.set(name, value) : next.delete(name))),
    clear: () =>
      update((next) => {
        const sort = next.get("sort");
        for (const key of [...next.keys()]) next.delete(key);
        if (sort) next.set("sort", sort);
      }),
  };
}

const LEGEND = "font-bold";
const CHECK_ROW = "flex min-h-11 cursor-pointer items-center gap-3 lg:min-h-9";
const CHECK = "size-5 shrink-0 accent-accent-on-ink";

export function FilterPanel({ groups, categories }: PanelProps) {
  const t = useTranslations("Cards");
  const { params, toggle, set, clear } = useFilters();

  const chips = [
    ...groups.flatMap((group) =>
      params.getAll(group.name).flatMap((value) => {
        const option = group.options.find((o) => o.value === value);
        return option ? [{ ...option, name: group.name }] : [];
      }),
    ),
    ...categories.filter((c) => c.value === params.get("category")).map((c) => ({ ...c, name: "category" })),
  ];

  return (
    <div className="grid gap-5">
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button
              key={chip.name + chip.value}
              type="button"
              aria-label={t("remove", { name: chip.label })}
              onClick={() => toggle(chip.name, chip.value)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-snow px-3 text-sm font-medium text-ink"
            >
              {chip.label}
              <Icon name="close" className="size-3.5" />
            </button>
          ))}
          <button type="button" onClick={clear} className="min-h-9 px-1 text-sm font-medium underline">
            {t("clear")}
          </button>
        </div>
      )}

      {categories.length > 0 && (
        <label className="grid gap-2">
          <span className={LEGEND}>{t("category")}</span>
          <select
            value={categories.some((c) => c.value === params.get("category")) ? params.get("category")! : ""}
            onChange={(event) => set("category", event.target.value)}
            className="h-12 rounded-lg border border-edge bg-panel px-3 text-base"
          >
            <option value="">{t("anyCategory")}</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
      )}

      {groups
        .filter((group) => group.options.length > 0)
        .map((group) => (
          <CheckGroup key={group.name} group={group} chosen={params.getAll(group.name)} onToggle={(value) => toggle(group.name, value)} />
        ))}

      <fieldset>
        <legend className={LEGEND}>{t("priceRange")}</legend>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {(["min", "max"] as const).map((name) => (
            <PriceInput key={name} label={t(name)} value={params.get(name) ?? ""} onCommit={(value) => set(name, value)} />
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Closed by default past the first few, so the list stays short on a phone. */
function CheckGroup({ group, chosen, onToggle }: { group: FilterGroup; chosen: string[]; onToggle: (value: string) => void }) {
  const [open, setOpen] = useState(group.open || chosen.length > 0);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="group border-t border-line pt-3">
      <summary className={`${LEGEND} flex min-h-9 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden`}>
        {group.label}
        <Icon name="chevron" className="size-5 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div role="group" aria-label={group.label} className="-mx-1 max-h-64 overflow-y-auto px-1">
        {group.options.map((option) => (
          <label key={option.value} className={CHECK_ROW}>
            <input type="checkbox" className={CHECK} checked={chosen.includes(option.value)} onChange={() => onToggle(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </details>
  );
}

/** Applies when leaving the field or pressing enter, not on every digit. */
function PriceInput({ label, value, onCommit }: { label: string; value: string; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft);
    setDraft(null);
  };
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        inputMode="numeric"
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, "").slice(0, 6))}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
        className="h-12 w-full rounded-lg border border-edge bg-panel px-3 text-base"
      />
    </label>
  );
}

export function MobileFilters(props: PanelProps) {
  const t = useTranslations("Cards");
  const common = useTranslations("Common");
  const params = useSearchParams();
  const dialog = useRef<HTMLDialogElement>(null);
  const active = [...params.keys()].filter((key) => !["sort", "page", "q"].includes(key)).length;

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-snow px-4 font-semibold text-ink lg:hidden"
      >
        <Icon name="filter" className="size-5" />
        {active ? t("filtersActive", { count: active }) : t("filters")}
      </button>
      <Dialog ref={dialog} label={t("filters")} className="inset-y-0 right-0 left-auto h-dvh w-full max-w-md bg-ink text-snow">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line pl-4">
            <h2 className="display text-xl">{t("filters")}</h2>
            <button type="button" aria-label={common("close")} className="grid size-14 place-items-center" onClick={() => dialog.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <FilterPanel {...props} />
          </div>
          <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" aria-live="polite" onClick={() => dialog.current?.close()} className="min-h-13 w-full rounded-lg bg-accent font-semibold text-on-accent">
              {t("show", { count: props.count })}
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export function SortSelect() {
  const t = useTranslations("Cards");
  const { params, set } = useFilters();
  const options = [
    ["", t("sortNewest")],
    ["price-asc", t("sortPriceAsc")],
    ["price-desc", t("sortPriceDesc")],
  ];
  const current = params.get("sort") ?? "";

  return (
    <select
      aria-label={t("sort")}
      value={options.some(([value]) => value === current) ? current : ""}
      onChange={(event) => set("sort", event.target.value)}
      className="h-12 min-w-0 rounded-lg border border-edge bg-panel px-3 text-base"
    >
      {options.map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  );
}
