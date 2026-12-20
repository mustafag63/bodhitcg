import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/category-form";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { loadCategories, loadLists } from "@/lib/catalog-data";

export const instant = false;
export const metadata: Metadata = { title: "Add category" };

export default async function NewCategoryPage({ searchParams }: PageProps<"/admin/categories/new">) {
  const db = await authorizedDb();
  const [{ parent }, categories, lists] = await Promise.all([searchParams, loadCategories(db), loadLists(db)]);
  const mains = categories.filter((c) => !c.parentId);

  return (
    <>
      <PageHeader title="Add category" back={{ href: "/admin/categories", label: "Categories" }} />
      <Fresh version={String(parent)}>
      <CategoryForm
        id={null}
        mains={mains}
        ruleOptions={{ type: lists.type, language: lists.language }}
        hasChildren={false}
        initial={{
          nameNl: "", nameEn: "", parentId: mains.find((m) => m.id === parent)?.id ?? null, image: null,
          rule: null, ruleOptionId: null, showInMenu: true, showOnHome: false,
        }}
      />
      </Fresh>
    </>
  );
}
