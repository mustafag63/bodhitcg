"use client";

import { useState } from "react";
import { saveOption } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FORMS, type Option, type ProductForm } from "@/lib/catalog";
import { Field } from "./field";
import { runAction } from "./run-action";

export type ListKey = "type" | "sealed_kind" | "language" | "rarity" | "condition" | "grader" | "badge";

export const LIST_INFO: Record<ListKey, { one: string; many: string; example: string }> = {
  type: { one: "product type", many: "Product types", example: "Binder" },
  sealed_kind: { one: "sealed kind", many: "Sealed kinds", example: "Booster bundle" },
  language: { one: "language", many: "Languages", example: "Italiaans" },
  rarity: { one: "rarity", many: "Rarities", example: "Shiny Rare" },
  condition: { one: "condition", many: "Conditions", example: "Near Mint" },
  grader: { one: "grading company", many: "Grading companies", example: "TAG" },
  badge: { one: "badge", many: "Badges", example: "Topstuk" },
};

const FORM_HELP: Record<ProductForm, string> = {
  single: "A loose card: set, number, rarity and condition",
  graded: "A slab: like a card, with grading company and grade",
  sealed: "Sealed: kind of product, without card details",
  lot: "Something else: only the basics",
};

/** Adds or edits one value of a dropdown list. Mount it with a key, so it starts fresh. */
export function OptionDialog({
  list,
  option,
  onClose,
  onSaved,
}: {
  list: ListKey;
  option?: Option;
  onClose: () => void;
  onSaved?: (option: Option) => void;
}) {
  const [nl, setNl] = useState(option?.nl ?? "");
  const [en, setEn] = useState(option?.en ?? "");
  const [color, setColor] = useState(option?.color ?? "#0e0f12");
  const [form, setForm] = useState<ProductForm>(option?.form ?? "lot");
  const [saving, setSaving] = useState(false);
  const { one, example } = LIST_INFO[list];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    event.stopPropagation(); // This dialog can be open inside the product form.
    setSaving(true);
    const badgeColor = list === "badge" ? color : null;
    const optionForm = list === "type" ? form : null;
    const result = await runAction(
      saveOption(option?.id ?? null, { list, nameNl: nl, nameEn: en, color: badgeColor, form: optionForm }),
    );
    setSaving(false);
    if (!result) return;
    onSaved?.({ id: result.id, slug: option?.slug ?? "", nl: nl.trim(), en: en.trim(), color: badgeColor, form: optionForm });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{option ? `Edit ${one}` : `Add ${one}`}</DialogTitle>
            <DialogDescription>It will be available in the product form right away.</DialogDescription>
          </DialogHeader>
          <Field id="option-nl" label="Name in Dutch" help={`For example "${example}".`}>
            <Input id="option-nl" value={nl} onChange={(e) => setNl(e.target.value)} required maxLength={60} autoFocus />
          </Field>
          <Field id="option-en" label="Name in English" help="Leave empty to use the Dutch name.">
            <Input id="option-en" value={en} onChange={(e) => setEn(e.target.value)} maxLength={60} />
          </Field>
          {list === "badge" && (
            <Field id="option-color" label="Color" help="The text color is chosen for you, so it stays readable.">
              <Input id="option-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-20 p-1" />
            </Field>
          )}
          {list === "type" && !option && (
            <Field id="option-form" label="Fields to fill in" help="This cannot be changed later.">
              <NativeSelect id="option-form" value={form} onChange={(e) => setForm(e.target.value as ProductForm)}>
                {FORMS.map((f) => (
                  <NativeSelectOption key={f} value={f}>{FORM_HELP[f]}</NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
