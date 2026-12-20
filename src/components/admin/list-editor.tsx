"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { saveOrder, trashOption } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import type { Option } from "@/lib/catalog";
import { ConfirmDialog } from "./confirm-dialog";
import { type ListKey, OptionDialog } from "./option-dialog";
import { runAction } from "./run-action";
import { SortableList } from "./sortable-list";

export function ListEditor({ list, options, addLabel }: { list: ListKey; options: Option[]; addLabel: string }) {
  const [rows, setRows] = useState(options);
  const [editing, setEditing] = useState<Option | "new" | null>(null);
  const [deleting, setDeleting] = useState<Option | null>(null);

  return (
    <>
      <Button className="mb-4" onClick={() => setEditing("new")}>
        <Plus aria-hidden />
        {addLabel}
      </Button>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">This list is empty. Add the first one.</p>
      ) : (
        <SortableList
          items={rows}
          label={(o) => o.en || o.nl}
          className="divide-y rounded-xl border bg-card"
          itemClassName="flex items-center bg-card first:rounded-t-xl last:rounded-b-xl"
          onReorder={async (next) => {
            const before = rows;
            setRows(next);
            if (!(await runAction(saveOrder("list_options", next.map((o) => o.id))))) setRows(before);
          }}
        >
          {(option, handle) => (
            <>
              {handle}
              {option.color && <span className="mr-2 size-5 shrink-0 rounded-full border" style={{ background: option.color }} aria-hidden />}
              <span className="min-w-0 flex-1 py-2">
                <span className="font-medium">{option.nl}</span>
                {option.en && option.en !== option.nl && <span className="text-muted-foreground"> / {option.en}</span>}
              </span>
              <Button variant="ghost" size="icon" aria-label={`Edit ${option.nl}`} onClick={() => setEditing(option)}>
                <Pencil aria-hidden />
              </Button>
              <Button variant="ghost" size="icon" className="text-destructive" aria-label={`Delete ${option.nl}`} onClick={() => setDeleting(option)}>
                <Trash2 aria-hidden />
              </Button>
            </>
          )}
        </SortableList>
      )}

      {editing && (
        <OptionDialog
          list={list}
          option={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) =>
            setRows((current) =>
              editing !== "new"
                ? current.map((o) => (o.id === saved.id ? saved : o))
                : list === "season"
                  ? [saved, ...current]
                  : [...current, saved],
            )
          }
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.nl}”?`}
        description="You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={async () => {
          const gone = deleting!;
          if (await runAction(trashOption(gone.id), "Moved to trash ✓")) {
            setRows((current) => current.filter((o) => o.id !== gone.id));
          }
        }}
      />
    </>
  );
}
