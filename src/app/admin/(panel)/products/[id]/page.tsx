import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Fresh } from "@/components/admin/fresh";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { loadCategories, loadLists, toVariants } from "@/lib/catalog-data";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Edit product" };

const numberText = (price: number | null) => (price === null ? "" : String(price).replace(".", ","));

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const db = await authorizedDb();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [product, lists, categories] = await Promise.all([
    db
      .from("products")
      .select("*, images:product_images(*), links:product_categories(category_id), badges:product_badges(badge_id)")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle(),
    loadLists(db),
    loadCategories(db),
  ]);
  if (product.error) throw product.error;
  if (!product.data) notFound();
  const p = product.data;

  return (
    <>
      <PageHeader title="Edit product" back={{ href: "/admin/products", label: "Products" }} />
      <Fresh version={`${id} ${p.updated_at}`}>
      <ProductForm
        id={id}
        slug={p.slug}
        lists={lists}
        categories={categories}
        initial={{
          name: p.name,
          typeId: p.type_id,
          setId: p.set_id ?? "",
          cardNumber: p.card_number ?? "",
          languageId: p.language_id ?? "",
          rarityId: p.rarity_id ?? "",
          conditionId: p.condition_id ?? "",
          sealedKindId: p.sealed_kind_id ?? "",
          graderId: p.grader_id ?? "",
          grade: numberText(p.grade),
          certNumber: p.cert_number ?? "",
          variants: toVariants(p),
          quantity: String(p.quantity),
          reserved: String(p.reserved_quantity),
          price: numberText(p.price_eur),
          salePrice: numberText(p.sale_price_eur),
          featured: p.featured,
          conditionNotesNl: p.condition_notes_nl,
          conditionNotesEn: p.condition_notes_en,
          descriptionNl: p.description_nl,
          descriptionEn: p.description_en,
          categoryIds: p.links.map((l) => l.category_id),
          badgeIds: p.badges.map((b) => b.badge_id),
          images: p.images
            .toSorted((a, b) => a.position - b.position)
            .map((i) => ({
              path: i.storage_path,
              previewPath: i.preview_path,
              width: i.width,
              height: i.height,
              url: imageUrl(i.storage_path),
            })),
        }}
      />
      </Fresh>
    </>
  );
}
