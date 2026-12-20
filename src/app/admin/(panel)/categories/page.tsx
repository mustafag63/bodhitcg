import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CategoryList } from "@/components/admin/category-list";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { authorizedDb } from "@/lib/auth/session";
import { matchesCategory } from "@/lib/catalog";
import { loadCategories, loadProducts } from "@/lib/catalog-data";

export const instant = false;
export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const db = await authorizedDb();
  const [categories, products, settings] = await Promise.all([
    loadCategories(db),
    loadProducts(db),
    db.from("site_settings").select("new_in_days").single(),
  ]);
  if (settings.error) throw settings.error;
  const clock = { newInDays: settings.data.new_in_days, now: new Date().getTime() };
  const rows = categories.map((c) => ({
    ...c,
    count: products.filter((p) => matchesCategory(p, c, clock)).length,
  }));

  return (
    <>
      <PageHeader
        title="Categories"
        help="Eras with their sets, plus collections such as Graded. Drag to change the order on the site."
      >
        <Button asChild>
          <Link href="/admin/categories/new"><Plus aria-hidden />Add category</Link>
        </Button>
      </PageHeader>
      <Fresh version={JSON.stringify(rows.map((row) => ({ ...row, position: 0 })).toSorted((a, b) => a.id.localeCompare(b.id)))}>
        <CategoryList categories={rows} />
      </Fresh>
    </>
  );
}
