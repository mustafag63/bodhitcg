import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { RestoreButton } from "@/components/admin/restore-button";
import { SECTION_INFO } from "@/components/admin/section-info";
import type { SectionType } from "@/lib/admin-input";
import { authorizedDb } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Trash" };

const DAY = 86_400_000;
const LIST_NAMES: Record<string, string> = {
  type: "Product type", sealed_kind: "Sealed kind", language: "Language", rarity: "Rarity", condition: "Condition",
  grader: "Grading company", badge: "Badge",
};

const titled = (row: { id: string; title_nl: string; title_en: string; deleted_at: string | null }, unnamed = "Without title") => ({
  id: row.id,
  name: row.title_en || row.title_nl || unnamed,
  deletedAt: row.deleted_at!,
});

export default async function TrashPage() {
  const db = await authorizedDb();
  const [products, categories, options, pages, slides, sections, columns, menu, footer] = await Promise.all([
    db.from("products").select("id, name, card_number, deleted_at").not("deleted_at", "is", null),
    db.from("categories").select("id, name_nl, name_en, deleted_at").not("deleted_at", "is", null),
    db.from("list_options").select("id, list, name_nl, name_en, deleted_at").not("deleted_at", "is", null),
    db.from("pages").select("id, title_nl, title_en, deleted_at").not("deleted_at", "is", null),
    db.from("hero_slides").select("id, title_nl, title_en, deleted_at").not("deleted_at", "is", null),
    db.from("home_sections").select("id, type, title_nl, title_en, deleted_at").not("deleted_at", "is", null),
    db.from("footer_columns").select("id, title_nl, title_en, deleted_at").not("deleted_at", "is", null),
    db.from("menu_items").select("id, label_nl, label_en, deleted_at").not("deleted_at", "is", null),
    db.from("footer_links").select("id, label_nl, label_en, deleted_at").not("deleted_at", "is", null),
  ]);
  const error = [products, categories, options, pages, slides, sections, columns, menu, footer].find((r) => r.error)?.error;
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
    ...pages.data!.map((p) => ({ table: "pages" as const, kind: "Page", ...titled(p) })),
    ...slides.data!.map((s) => ({ table: "hero_slides" as const, kind: "Slide", ...titled(s) })),
    ...sections.data!.map((s) => ({
      table: "home_sections" as const, kind: "Homepage section", ...titled(s, SECTION_INFO[s.type as SectionType].name),
    })),
    ...columns.data!.map((c) => ({ table: "footer_columns" as const, kind: "Footer column", ...titled(c) })),
    ...menu.data!.map((m) => ({ table: "menu_items" as const, kind: "Menu item", ...titled({ ...m, title_nl: m.label_nl, title_en: m.label_en }) })),
    ...footer.data!.map((l) => ({ table: "footer_links" as const, kind: "Footer link", ...titled({ ...l, title_nl: l.label_nl, title_en: l.label_en }) })),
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
