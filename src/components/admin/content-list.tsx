"use client";

import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { saveOrder } from "@/actions/catalog";
import { setActive } from "@/actions/content";
import { Switch } from "@/components/ui/switch";
import { runAction } from "./run-action";
import { SortableList } from "./sortable-list";

export type ContentRow = { id: string; name: string; help: string; active: boolean; href: string; image?: string | null };

/** A list to drag into order, switch on and off, and open. */
export function ContentList({ table, rows: initial }: { table: "hero_slides" | "home_sections"; rows: ContentRow[] }) {
  const [rows, setRows] = useState(initial);

  return (
    <SortableList
      items={rows}
      label={(row) => row.name}
      className="divide-y rounded-xl border bg-card"
      itemClassName="flex items-center gap-1 bg-card pr-3 first:rounded-t-xl last:rounded-b-xl"
      onReorder={async (next) => {
        const before = rows;
        setRows(next);
        if (!(await runAction(saveOrder(table, next.map((r) => r.id))))) setRows(before);
      }}
    >
      {(row, handle) => (
        <>
          {handle}
          <Link href={row.href} className={`flex min-w-0 flex-1 items-center gap-3 py-3 ${row.active ? "" : "opacity-60"}`}>
            {row.image !== undefined && (
              <span className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                {row.image && <Image src={row.image} alt="" fill sizes="80px" className="object-cover" />}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{row.name}</span>
              <span className="block text-sm text-muted-foreground">{row.active ? row.help : "Hidden"}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
          <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
            <Switch
              aria-label={`Show ${row.name}`}
              checked={row.active}
              onCheckedChange={async (active) => {
                const flip = (on: boolean) =>
                  setRows((current) => current.map((r) => (r.id === row.id ? { ...r, active: on } : r)));
                flip(active);
                if (!(await runAction(setActive(table, row.id, active), active ? "Shown on the site ✓" : "Hidden ✓"))) flip(!active);
              }}
            />
          </label>
        </>
      )}
    </SortableList>
  );
}
