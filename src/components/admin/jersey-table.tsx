"use client";

import { Copy, ExternalLink, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { duplicateJersey, setJerseyStatus, trashJerseys } from "@/actions/jerseys";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type Status, STATUSES } from "@/lib/catalog";
import { ConfirmDialog } from "./confirm-dialog";
import { runAction } from "./run-action";

type Row = { id: string; slug: string; name: string; details: string; status: Status; image: string | null };

const STATUS: Record<Status, { label: string; style: string }> = {
  available: { label: "Available", style: "border-green-700/30 bg-green-50 text-green-800" },
  reserved: { label: "Reserved", style: "border-amber-700/30 bg-amber-50 text-amber-900" },
  sold: { label: "Sold", style: "border-input bg-muted text-muted-foreground" },
};
const nextStatus = (status: Status) => STATUSES[(STATUSES.indexOf(status) + 1) % STATUSES.length];

export function JerseyTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [shown, showStatus] = useOptimistic(rows, (current, change: { ids: string[]; status: Status }) =>
    current.map((row) => (change.ids.includes(row.id) ? { ...row, status: change.status } : row)),
  );

  const changeStatus = (ids: string[], status: Status) =>
    startTransition(async () => {
      showStatus({ ids, status });
      const done = await runAction(setJerseyStatus(ids, status), `Marked as ${status} ✓`);
      if (done) setSelected([]);
    });

  const remove = (ids: string[]) =>
    startTransition(async () => {
      const done = await runAction(
        trashJerseys(ids),
        ids.length === 1 ? "Moved to trash ✓" : `${ids.length} jerseys moved to trash ✓`,
      );
      if (done) setSelected([]);
    });

  const duplicate = (id: string) =>
    startTransition(async () => {
      const copy = await runAction(duplicateJersey(id), "Copied ✓ You are now editing the copy");
      if (copy) router.push(`/admin/jerseys/${copy.id}`);
    });

  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        No jerseys match. Try another search or clear the filters.
      </p>
    );
  }

  const allSelected = selected.length === rows.length;

  return (
    <>
      <div className="rounded-xl border bg-card" aria-busy={pending}>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 border-b px-3 text-sm text-muted-foreground">
          <Checkbox
            className="size-5"
            checked={allSelected ? true : selected.length ? "indeterminate" : false}
            onCheckedChange={() => setSelected(allSelected ? [] : rows.map((r) => r.id))}
          />
          {selected.length ? `${selected.length} selected` : "Select all"}
        </label>
        <ul className="divide-y">
          {shown.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 has-data-[state=checked]:bg-brand/15 sm:flex-nowrap">
              <label className="-my-3 -ml-3 grid cursor-pointer self-stretch place-items-center pl-3 pr-1">
                <Checkbox
                  className="size-5"
                  aria-label={`Select ${row.name}`}
                  checked={selected.includes(row.id)}
                  onCheckedChange={(on) =>
                    setSelected((current) => (on ? [...current, row.id] : current.filter((i) => i !== row.id)))
                  }
                />
              </label>
              <Link href={`/admin/jerseys/${row.id}`} className="flex min-w-0 flex-1 items-center gap-3 max-sm:basis-[calc(100%-3rem)]">
                <span className="relative h-15 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                  {row.image && <Image src={row.image} alt="" fill sizes="48px" className="object-cover" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-pretty font-medium leading-snug">{row.name}</span>
                  <span className="block text-sm text-muted-foreground">{row.details}</span>
                </span>
              </Link>
              <button
                type="button"
                disabled={pending}
                onClick={() => changeStatus([row.id], nextStatus(row.status))}
                aria-label={`${row.name}: ${STATUS[row.status].label}. Change to ${STATUS[nextStatus(row.status)].label}`}
                title={`Change to ${STATUS[nextStatus(row.status)].label}`}
                className={`min-h-10 w-22 shrink-0 rounded-full max-sm:ml-24 border text-sm font-semibold ${STATUS[row.status].style}`}
              >
                {STATUS[row.status].label}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="-mr-2 max-sm:ml-auto" aria-label={`More actions for ${row.name}`}>
                    <MoreVertical aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 [&_[role=menuitem]]:min-h-11">
                  <DropdownMenuItem asChild>
                    <Link href={`/admin/jerseys/${row.id}`}><Pencil aria-hidden /> Edit</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`/nl/jerseys/${row.slug}`} target="_blank"><ExternalLink aria-hidden /> View on site</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => duplicate(row.id)}><Copy aria-hidden /> Duplicate</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {STATUSES.filter((s) => s !== row.status).map((status) => (
                    <DropdownMenuItem key={status} onSelect={() => changeStatus([row.id], status)}>
                      Mark as {status}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting([row.id])}>
                    <Trash2 aria-hidden /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      </div>

      {selected.length > 0 && (
        <div
          role="toolbar"
          aria-label="Actions for the selected jerseys"
          className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-ink p-3 text-white md:bottom-4"
        >
          <span className="mr-auto px-1 text-sm">{selected.length} selected</span>
          {STATUSES.map((status) => (
            <Button key={status} size="sm" variant="secondary" disabled={pending} onClick={() => changeStatus(selected, status)}>
              {STATUS[status].label}
            </Button>
          ))}
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => setDeleting(selected)}>
            Delete
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={deleting.length > 0}
        onOpenChange={(open) => !open && setDeleting([])}
        title={deleting.length === 1 ? "Delete this jersey?" : `Delete ${deleting.length} jerseys?`}
        description="It disappears from the site right away. You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={() => remove(deleting)}
      />
    </>
  );
}
