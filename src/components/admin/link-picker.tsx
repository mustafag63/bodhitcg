"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { LinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";
import { Field } from "./field";

const LABELS: Record<SiteLink["type"], string> = {
  none: "Nothing",
  category: "A category or set",
  page: "A page",
  sets: "The list of all sets",
  filter: "A filtered list",
  url: "Another website",
};

export function LinkPicker({
  value,
  onChange,
  targets,
  types = ["none", "category", "page", "filter", "url"],
}: {
  value: SiteLink;
  onChange: (link: SiteLink) => void;
  targets: LinkTargets;
  types?: SiteLink["type"][];
}) {
  const [text, setText] = useState(value.type === "url" ? value.url : value.type === "filter" ? `/nl/cards?${value.query}` : "");

  function choose(type: SiteLink["type"]) {
    setText("");
    if (type === "category" || type === "page") {
      onChange({ type, id: (type === "page" ? targets.pages : targets.categories)[0]?.id ?? "" });
    } else if (type === "url") onChange({ type, url: "" });
    else if (type === "filter") onChange({ type, query: "" });
    else onChange({ type });
  }

  function type(input: string) {
    setText(input);
    if (value.type === "filter") onChange({ type: "filter", query: input.split("?")[1] ?? "" });
    else {
      const url = input.trim();
      onChange({ type: "url", url: !url || /^[a-z]+:/i.test(url) ? url : `https://${url}` });
    }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field id="link-type" label="Opens">
        <NativeSelect id="link-type" value={value.type} onChange={(e) => choose(e.target.value as SiteLink["type"])}>
          {types.map((t) => (
            <NativeSelectOption key={t} value={t}>{LABELS[t]}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      {(value.type === "category" || value.type === "page") && (
        <Field id="link-id" label={value.type === "page" ? "Which page" : "Which category or set"}>
          <NativeSelect id="link-id" value={value.id} onChange={(e) => onChange({ type: value.type, id: e.target.value })}>
            {(value.type === "page" ? targets.pages : targets.categories).map((t) => (
              <NativeSelectOption key={t.id} value={t.id}>{t.name}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      )}
      {value.type === "url" && (
        <Field id="link-url" label="Web address" help="For example https://www.instagram.com/yourname">
          <Input id="link-url" inputMode="url" autoCapitalize="none" autoCorrect="off" value={text} onChange={(e) => type(e.target.value)} aria-describedby="link-url-help" />
        </Field>
      )}
      {value.type === "filter" && (
        <Field id="link-filter" label="Address of the list" help="Open All cards on the site, choose filters, then copy the address and paste it here.">
          <Input id="link-filter" autoCapitalize="none" autoCorrect="off" value={text} onChange={(e) => type(e.target.value)} aria-describedby="link-filter-help" />
        </Field>
      )}
    </div>
  );
}
