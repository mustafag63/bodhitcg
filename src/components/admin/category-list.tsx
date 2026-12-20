"use client";

import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { saveOrder } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/catalog";
import { runAction } from "./run-action";
import { SortableList } from "./sortable-list";

type Row = Category & { count: number };

export function CategoryList({ categories }: { categories: Row[] }) {
  const [mains, setMains] = useState(categories.filter((c) => !c.parentId));

  return (
    <SortableList
      items={mains}
      label={(c) => c.en || c.nl}
      className="grid gap-3"
      itemClassName="rounded-xl border bg-card"
      onReorder={async (next) => {
        const before = mains;
        setMains(next);
        if (!(await runAction(saveOrder("categories", next.map((c) => c.id))))) setMains(before);
      }}
    >
      {(main, handle) => (
        <>
          <CategoryRow category={main} handle={handle} />
          {!main.rule && (
            <SubList parent={main} items={categories.filter((c) => c.parentId === main.id)} />
          )}
        </>
      )}
    </SortableList>
  );
}

function SubList({ parent, items }: { parent: Row; items: Row[] }) {
  const [rows, setRows] = useState(items);

  return (
    <div className="border-t py-1 pl-6 md:pl-10">
      {rows.length > 0 && (
        <SortableList
          items={rows}
          label={(c) => c.en || c.nl}
          itemClassName="bg-card"
          onReorder={async (next) => {
            const before = rows;
            setRows(next);
            if (!(await runAction(saveOrder("categories", next.map((c) => c.id))))) setRows(before);
          }}
        >
          {(category, handle) => <CategoryRow category={category} handle={handle} />}
        </SortableList>
      )}
      <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
        <Link href={`/admin/categories/new?parent=${parent.id}`}>
          <Plus aria-hidden />
          Add under {parent.en || parent.nl}
        </Link>
      </Button>
    </div>
  );
}

const RULES = {
  new_in: "Fills itself with new jerseys",
  retro: "Fills itself with retro jerseys",
  sale: "Fills itself with jerseys on sale",
  condition: "Fills itself by condition",
};

function CategoryRow({ category, handle }: { category: Row; handle: React.ReactNode }) {
  const facts = [
    category.count === 1 ? "1 jersey" : `${category.count} jerseys`,
    category.rule && RULES[category.rule],
    !category.rule && !category.showInMenu && "Hidden from menu",
    category.showOnHome && "On homepage",
  ].filter(Boolean);

  return (
    <div className="flex items-center gap-1 pr-2">
      {handle}
      <Link href={`/admin/categories/${category.id}`} className="flex min-w-0 flex-1 items-center gap-2 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{category.en || category.nl}</span>
          <span className="block text-sm text-muted-foreground">{facts.join(", ")}</span>
        </span>
        <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </div>
  );
}
