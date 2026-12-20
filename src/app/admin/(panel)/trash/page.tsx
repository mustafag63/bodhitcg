import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { RestoreButton } from "@/components/admin/restore-button";
import { authorizedDb } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Trash" };

const DAY = 86_400_000;
const LIST_NAMES: Record<string, string> = {
  type: "Product type", sealed_kind: "Sealed kind", language: "Language", rarity: "Rarity", condition: "Condition",
  grader: "Grading company", badge: "Badge",
};

export default async function TrashPage() {
  const db = await authorizedDb();
  const [products, categories, options] = await Promise.all([
    db.from("products").select("id, name, card_number, deleted_at").not("deleted_at", "is", null),
    db.from("categories").select("id, name_nl, name_en, deleted_at").not("deleted_at", "is", null),
    db.from("list_options").select("id, list, name_nl, name_en, deleted_at").not("deleted_at", "is", null),
  ]);
  const error = products.error ?? categories.error ?? options.error;
  if (error) throw error;

  const now = new Date().getTime();
  const items = [
    ...products.data!.map((p) => ({
      table: "products" as const, id: p.id, kind: "Product", deletedAt: p.deleted_at!,
      name: [p.name, p.card_number].filter(Boolean).join(" "),
    })),
    ...categories.data!.map((c) => ({
      table: "categories" as const, id: c.id, kind: "Category", deletedAt: c.deleted_at!, name: c.name_en || c.name_nl,
    })),
    ...options.data!.map((o) => ({
      table: "list_options" as const, id: o.id, kind: LIST_NAMES[o.list], deletedAt: o.deleted_at!, name: o.name_en || o.name_nl,
    })),
  ].toSorted((a, b) => b.deletedAt.localeCompare(a.deletedAt));

  return (
    <>
      <PageHeader title="Trash" help="Deleted items stay here for 30 days. After that they are removed for good." />
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">The trash is empty.</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {items.map((item) => {
            const days = Math.max(0, 30 - Math.floor((now - Date.parse(item.deletedAt)) / DAY));
            return (
              <li key={item.id} className="flex items-center gap-3 p-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{item.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {item.kind}, {days === 0 ? "removed today" : days === 1 ? "1 day left" : `${days} days left`}
                  </span>
                </span>
                <RestoreButton table={item.table} id={item.id} name={item.name} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
