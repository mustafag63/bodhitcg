"use client";

import { Copy, ExternalLink, Minus, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { changeStock, duplicateProduct, setStatus, type StockChange, trashProducts } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Status } from "@/lib/catalog";
import { ConfirmDialog } from "./confirm-dialog";
import { runAction } from "./run-action";

type Row = {
  id: string; slug: string; name: string; details: string; status: Status; quantity: number; reserved: number; image: string | null;
};

const STATUS_STYLE: Record<Status, string> = {
  available: "border-green-700/30 bg-green-50 text-green-800",
  reserved: "border-amber-700/30 bg-amber-50 text-amber-900",
  sold: "border-input bg-muted text-muted-foreground",
};

function statusText({ status, quantity, reserved }: Row) {
  if (status === "sold") return "Sold";
  if (status === "reserved") return quantity === 1 ? "Reserved" : `All ${quantity} reserved`;
  return reserved ? `${quantity - reserved} free, ${reserved} reserved` : "Available";
}

/** The same sum as the database does, to show the result right away. */
function withChange(row: Row, change: StockChange): Row {
  const [stock, held] = { add: [1, 0], remove: [-1, 0], reserve: [0, 1], release: [0, -1], sellReserved: [-1, -1] }[change];
  const quantity = Math.max(0, row.quantity + stock);
  const reserved = Math.min(quantity, Math.max(0, row.reserved + held));
  return { ...row, quantity, reserved, status: quantity === 0 ? "sold" : reserved >= quantity ? "reserved" : "available" };
}

export function ProductTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [shown, showChange] = useOptimistic(rows, (current, { id, change }: { id: string; change: StockChange }) =>
    current.map((row) => (row.id === id ? withChange(row, change) : row)),
  );

  const stock = (id: string, change: StockChange, done: (left: number) => string, undo?: StockChange) =>
    startTransition(async () => {
      showChange({ id, change });
      const result = await runAction(changeStock(id, change), null);
      if (!result) return;
      toast.success(done(result.quantity), {
        id: `stock-${id}`,
        action: undo && { label: "Undo", onClick: () => stock(id, undo, () => "Undone ✓") },
      });
    });
  const left = (n: number) => `${n} in stock ✓`;

  const markAll = (status: "sold" | "reserved" | "released") =>
    startTransition(async () => {
      if (await runAction(setStatus(selected, status))) setSelected([]);
    });

  const remove = (ids: string[]) =>
    startTransition(async () => {
      const done = await runAction(
        trashProducts(ids),
        ids.length === 1 ? "Moved to trash ✓" : `${ids.length} products moved to trash ✓`,
      );
      if (done) setSelected([]);
    });

  const duplicate = (id: string) =>
    startTransition(async () => {
      const copy = await runAction(duplicateProduct(id), "Copied ✓ You are now editing the copy");
      if (copy) router.push(`/admin/products/${copy.id}`);
    });

  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        No products match. Try another search or clear the filters.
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
            <li key={row.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 p-3 has-data-[state=checked]:bg-brand/15 lg:grid-cols-[auto_1fr_auto_auto]">
              <label className="-my-3 -ml-3 grid cursor-pointer place-items-center self-stretch pl-3 pr-1">
                <Checkbox
                  className="size-5"
                  aria-label={`Select ${row.name}`}
                  checked={selected.includes(row.id)}
                  onCheckedChange={(on) =>
                    setSelected((current) => (on ? [...current, row.id] : current.filter((i) => i !== row.id)))
                  }
                />
              </label>
              <Link href={`/admin/products/${row.id}`} className="flex min-w-0 items-center gap-3">
                <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                  {row.image && <Image src={row.image} alt="" fill sizes="48px" className="object-contain" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-pretty font-medium leading-snug">{row.name}</span>
                  <span className="block text-sm text-muted-foreground">{row.details}</span>
                </span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="-mr-2 lg:order-last" aria-label={`More actions for ${row.name}`}>
                    <MoreVertical aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 [&_[role=menuitem]]:min-h-11">
                  {row.quantity > row.reserved && (
                    <DropdownMenuItem onSelect={() => stock(row.id, "reserve", () => "Reserved one ✓", "release")}>
                      Reserve one for a customer
                    </DropdownMenuItem>
                  )}
                  {row.reserved > 0 && (
                    <>
                      <DropdownMenuItem onSelect={() => stock(row.id, "sellReserved", left)}>
                        Reserved one is sold
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => stock(row.id, "release", () => "Reservation removed ✓", "reserve")}>
                        Cancel one reservation
                      </DropdownMenuItem>
                    </>
                  )}
                  {row.quantity > 0 && <DropdownMenuSeparator />}
                  <DropdownMenuItem asChild>
                    <Link href={`/admin/products/${row.id}`}><Pencil aria-hidden /> Edit</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`/nl/cards/${row.slug}`} target="_blank"><ExternalLink aria-hidden /> View on site</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => duplicate(row.id)}><Copy aria-hidden /> Duplicate</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleting([row.id])}>
                    <Trash2 aria-hidden /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="col-span-3 flex flex-wrap items-center gap-2 pl-8 lg:col-span-1 lg:pl-0">
                <div className="flex items-center rounded-lg border">
                  <Button variant="ghost" size="icon" disabled={row.quantity === 0} aria-label={`One less of ${row.name}`} onClick={() => stock(row.id, "remove", left, "add")}>
                    <Minus aria-hidden />
                  </Button>
                  <span className="min-w-8 text-center font-bold tabular-nums">
                    <span className="sr-only">In stock: </span>{row.quantity}
                  </span>
                  <Button variant="ghost" size="icon" aria-label={`One more of ${row.name}`} onClick={() => stock(row.id, "add", left, "remove")}>
                    <Plus aria-hidden />
                  </Button>
                </div>
                {row.quantity > 0 && (
                  <Button variant="outline" aria-label={`Sold one of ${row.name}`} onClick={() => stock(row.id, "remove", (n) => (n ? `Sold one ✓ ${n} left` : "Sold out ✓"), "add")}>
                    Sold one
                  </Button>
                )}
                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[row.status]}`}>{statusText(row)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {selected.length > 0 && (
        <div
          role="toolbar"
          aria-label="Actions for the selected products"
          className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-ink p-3 text-white md:bottom-4"
        >
          <span className="mr-auto px-1 text-sm">{selected.length} selected</span>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => markAll("sold")}>Sold out</Button>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => markAll("reserved")}>Reserve</Button>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => markAll("released")}>Not reserved</Button>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => setDeleting(selected)}>Delete</Button>
        </div>
      )}

      <ConfirmDialog
        open={deleting.length > 0}
        onOpenChange={(open) => !open && setDeleting([])}
        title={deleting.length === 1 ? "Delete this product?" : `Delete ${deleting.length} products?`}
        description="It disappears from the site right away. You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={() => remove(deleting)}
      />
    </>
  );
}
