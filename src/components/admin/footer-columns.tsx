"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { saveOrder } from "@/actions/catalog";
import { saveContent, trashContent } from "@/actions/content";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { LinkTargets } from "@/lib/link-targets";
import { ConfirmDialog } from "./confirm-dialog";
import { LinkListEditor, type LinkRow } from "./link-list-editor";
import { runAction } from "./run-action";
import { SortableList } from "./sortable-list";
import { TextPair } from "./text-pair";

type Column = { id: string; title_nl: string; title_en: string; links: LinkRow[] };

export function FooterColumns({ columns: initial, targets }: { columns: Column[]; targets: LinkTargets }) {
  const [columns, setColumns] = useState(initial);
  const [editing, setEditing] = useState<Column | "new" | null>(null);
  const [deleting, setDeleting] = useState<Column | null>(null);
  const name = (column: Column) => column.title_en || column.title_nl;

  return (
    <section aria-labelledby="columns">
      <h2 id="columns" className="mb-3 text-lg font-bold">Columns</h2>
      <SortableList
        items={columns}
        label={name}
        className="grid gap-3 empty:hidden"
        itemClassName="rounded-xl border bg-card"
        onReorder={async (next) => {
          const before = columns;
          setColumns(next);
          if (!(await runAction(saveOrder("footer_columns", next.map((c) => c.id))))) setColumns(before);
        }}
      >
        {(column, handle) => (
          <>
            <div className="flex items-center gap-1 pr-1">
              {handle}
              <h3 className="min-w-0 flex-1 py-3 font-bold">{name(column)}</h3>
              <Button variant="ghost" size="icon" aria-label={`Rename ${name(column)}`} onClick={() => setEditing(column)}><Pencil aria-hidden /></Button>
              <Button variant="ghost" size="icon" className="text-destructive" aria-label={`Delete ${name(column)}`} onClick={() => setDeleting(column)}><Trash2 aria-hidden /></Button>
            </div>
            <LinkListEditor rows={column.links} targets={targets} columnId={column.id} />
          </>
        )}
      </SortableList>
      <Button className="mt-4" onClick={() => setEditing("new")}><Plus aria-hidden />Add column</Button>

      {editing && <ColumnDialog column={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting && name(deleting)}”?`}
        description="The column disappears with its links. You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={async () => {
          await runAction(trashContent("footer_columns", deleting!.id), "Moved to trash ✓");
        }}
      />
    </section>
  );
}

function ColumnDialog({ column, onClose }: { column: Column | null; onClose: () => void }) {
  const [values, setValues] = useState({ title_nl: column?.title_nl ?? "", title_en: column?.title_en ?? "" });
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            if (await runAction(saveContent("footer_columns", column?.id ?? null, values))) onClose();
            setSaving(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>{column ? "Rename column" : "Add column"}</DialogTitle>
            <DialogDescription>A column shows once it has at least one link.</DialogDescription>
          </DialogHeader>
          <TextPair name="title" label="Title" values={values} maxLength={40} required onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))} />
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="lg" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
