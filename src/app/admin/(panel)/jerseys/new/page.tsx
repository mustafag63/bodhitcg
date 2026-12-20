import type { Metadata } from "next";
import { Fresh } from "@/components/admin/fresh";
import { JerseyForm } from "@/components/admin/jersey-form";
import { EMPTY_JERSEY } from "@/components/admin/jersey-values";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { loadCategories, loadLists } from "@/lib/catalog-data";

export const instant = false;
export const metadata: Metadata = { title: "Add jersey" };

export default async function NewJerseyPage() {
  const db = await authorizedDb();
  const [lists, categories] = await Promise.all([loadLists(db), loadCategories(db)]);

  return (
    <>
      <PageHeader title="Add jersey" back={{ href: "/admin/jerseys", label: "Jerseys" }} />
      <Fresh>
        <JerseyForm id={null} initial={EMPTY_JERSEY} lists={lists} categories={categories} />
      </Fresh>
    </>
  );
}
