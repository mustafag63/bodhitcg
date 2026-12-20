"use client";

import { useState } from "react";
import { saveOption } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Option } from "@/lib/catalog";
import { Field } from "./field";
import { runAction } from "./run-action";

export type ListKey = "type" | "condition" | "size" | "season" | "badge";

export const LIST_INFO: Record<ListKey, { one: string; many: string; example: string }> = {
  type: { one: "type", many: "Types", example: "Thuis" },
  condition: { one: "condition", many: "Conditions", example: "Gebruikt, goed" },
  size: { one: "size", many: "Sizes", example: "XL" },
  season: { one: "season", many: "Seasons", example: "1998/99" },
  badge: { one: "badge", many: "Badges", example: "Zeldzaam" },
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
  const [saving, setSaving] = useState(false);
  const { one, example } = LIST_INFO[list];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    event.stopPropagation(); // This dialog can be open inside the jersey form.
    setSaving(true);
    const badgeColor = list === "badge" ? color : null;
    const result = await runAction(
      saveOption(option?.id ?? null, { list, nameNl: nl, nameEn: en, color: badgeColor }),
    );
    setSaving(false);
    if (!result) return;
    onSaved?.({ id: result.id, slug: option?.slug ?? "", nl: nl.trim(), en: en.trim(), color: badgeColor });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{option ? `Edit ${one}` : `Add ${one}`}</DialogTitle>
            <DialogDescription>It will be available in the jersey form right away.</DialogDescription>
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
