"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { saveOrder } from "@/actions/catalog";
import { saveContent, setActive, trashContent } from "@/actions/content";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { LinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";
import { ConfirmDialog } from "./confirm-dialog";
import { LinkPicker } from "./link-picker";
import { runAction } from "./run-action";
import { SortableList } from "./sortable-list";
import { TextPair } from "./text-pair";

export type LinkRow = { id: string; label_nl: string; label_en: string; link: SiteLink; help: string; active?: boolean };

/** Names with a link: the menu, or one column of the footer. Give "columnId" for the footer. */
export function LinkListEditor({ rows: initial, targets, columnId }: { rows: LinkRow[]; targets: LinkTargets; columnId?: string }) {
  const table = columnId ? "footer_links" : "menu_items";
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<LinkRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<LinkRow | null>(null);
  const name = (row: LinkRow) => row.label_en || row.label_nl;

  return (
    <>
      {rows.length > 0 && (
        <SortableList
          items={rows}
          label={name}
          className={columnId ? "divide-y border-t" : "divide-y rounded-xl border bg-card"}
          itemClassName="flex items-center gap-1 bg-card pr-1 first:rounded-t-xl last:rounded-b-xl"
          onReorder={async (next) => {
            const before = rows;
            setRows(next);
            if (!(await runAction(saveOrder(table, next.map((r) => r.id))))) setRows(before);
          }}
        >
          {(row, handle) => (
            <>
              {handle}
              <span className={`min-w-0 flex-1 py-2.5 ${row.active === false ? "opacity-60" : ""}`}>
                <span className="block font-medium">{name(row)}</span>
                <span className="block break-words text-sm text-muted-foreground">{row.active === false ? "Hidden" : row.help}</span>
              </span>
              {row.active !== undefined && (
                <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                  <Switch
                    aria-label={`Show ${name(row)}`}
                    checked={row.active}
                    onCheckedChange={async (active) => {
                      const flip = (on: boolean) => setRows((all) => all.map((r) => (r.id === row.id ? { ...r, active: on } : r)));
                      flip(active);
                      if (!(await runAction(setActive("menu_items", row.id, active), active ? "Shown in the menu ✓" : "Hidden ✓"))) flip(!active);
                    }}
                  />
                </label>
              )}
              <Button variant="ghost" size="icon" aria-label={`Edit ${name(row)}`} onClick={() => setEditing(row)}><Pencil aria-hidden /></Button>
              <Button variant="ghost" size="icon" className="text-destructive" aria-label={`Delete ${name(row)}`} onClick={() => setDeleting(row)}><Trash2 aria-hidden /></Button>
            </>
          )}
        </SortableList>
      )}
      <Button variant={columnId ? "ghost" : "default"} className={columnId ? "m-2" : "mt-4"} onClick={() => setEditing("new")}>
        <Plus aria-hidden />
        {columnId ? "Add link" : "Add menu item"}
      </Button>

      {editing && (
        <LinkDialog
          row={editing === "new" ? null : editing}
          targets={targets}
          isMenu={!columnId}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const id = editing === "new" ? null : editing.id;
            const saved = await runAction(
              columnId ? saveContent("footer_links", id, { ...values, column_id: columnId }) : saveContent("menu_items", id, values),
            );
            // The page loads again with the new list, including the description of the link.
            if (saved) setEditing(null);
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting && name(deleting)}”?`}
        description="Only this link disappears, not what it opens. You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={async () => {
          await runAction(trashContent(table, deleting!.id), "Moved to trash ✓");
        }}
      />
    </>
  );
}

type Values = Pick<LinkRow, "label_nl" | "label_en" | "link">;

function LinkDialog({
  row,
  targets,
  isMenu,
  onClose,
  onSave,
}: {
  row: LinkRow | null;
  targets: LinkTargets;
  isMenu: boolean;
  onClose: () => void;
  onSave: (values: Values) => Promise<void>;
}) {
  const [values, setValues] = useState<Values>({
    label_nl: row?.label_nl ?? "",
    label_en: row?.label_en ?? "",
    link: row?.link ?? { type: "category", id: targets.categories[0]?.id ?? "" },
  });
  const [saving, setSaving] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            await onSave(values);
            setSaving(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{row ? "Edit link" : isMenu ? "Add menu item" : "Add link"}</DialogTitle>
            <DialogDescription>Choose a short name and what it opens.</DialogDescription>
          </DialogHeader>
          <TextPair name="label" label="Name" values={values} maxLength={isMenu ? 40 : 60} required onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))} />
          <LinkPicker
            value={values.link}
            targets={targets}
            types={isMenu ? ["category", "page", "sets", "filter", "url"] : ["category", "page", "filter", "url"]}
            onChange={(link) => setValues((v) => ({ ...v, link }))}
          />
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="lg" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
