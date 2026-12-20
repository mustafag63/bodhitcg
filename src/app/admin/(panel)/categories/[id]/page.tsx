import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/category-form";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { loadCategories, loadLists } from "@/lib/catalog-data";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Edit category" };

export default async function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  const db = await authorizedDb();
  const [{ id }, categories, lists] = await Promise.all([params, loadCategories(db), loadLists(db)]);
  const category = categories.find((c) => c.id === id);
  if (!category) notFound();

  return (
    <>
      <PageHeader title="Edit category" back={{ href: "/admin/categories", label: "Categories" }} />
      <Fresh version={JSON.stringify(category)}>
      <CategoryForm
        id={id}
        slug={category.slug}
        mains={categories.filter((c) => !c.parentId)}
        ruleOptions={{ type: lists.type, language: lists.language }}
        hasChildren={categories.some((c) => c.parentId === id)}
        initial={{
          nameNl: category.nl,
          nameEn: category.en,
          parentId: category.parentId,
          rule: category.rule,
          ruleOptionId: category.ruleOptionId,
          showInMenu: category.showInMenu,
          showOnHome: category.showOnHome,
          image: category.imagePath
            ? { path: category.imagePath, previewPath: null, width: 1, height: 1, url: imageUrl(category.imagePath) }
            : null,
        }}
      />
      </Fresh>
    </>
  );
}
