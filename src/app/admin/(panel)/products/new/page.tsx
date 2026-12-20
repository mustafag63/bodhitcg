import type { Metadata } from "next";
import { Fresh } from "@/components/admin/fresh";
import { ProductForm } from "@/components/admin/product-form";
import { EMPTY_PRODUCT } from "@/components/admin/product-values";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { loadCategories, loadLists } from "@/lib/catalog-data";

export const instant = false;
export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const db = await authorizedDb();
  const [lists, categories] = await Promise.all([loadLists(db), loadCategories(db)]);

  return (
    <>
      <PageHeader title="Add product" back={{ href: "/admin/products", label: "Products" }} />
      <Fresh>
        <ProductForm id={null} initial={{ ...EMPTY_PRODUCT, typeId: lists.type[0]?.id ?? "", languageId: lists.language[0]?.id ?? "" }} lists={lists} categories={categories} />
      </Fresh>
    </>
  );
}
