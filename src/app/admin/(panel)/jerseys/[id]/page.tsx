import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Fresh } from "@/components/admin/fresh";
import { JerseyForm } from "@/components/admin/jersey-form";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import type { Status } from "@/lib/catalog";
import { loadCategories, loadLists } from "@/lib/catalog-data";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Edit jersey" };

const priceText = (price: number | null) => (price === null ? "" : String(price).replace(".", ","));

export default async function EditJerseyPage({ params }: PageProps<"/admin/jerseys/[id]">) {
  const db = await authorizedDb();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [jersey, lists, categories] = await Promise.all([
    db
      .from("jerseys")
      .select("*, images:jersey_images(*), links:jersey_categories(category_id), badges:jersey_badges(badge_id)")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle(),
    loadLists(db),
    loadCategories(db),
  ]);
  if (jersey.error) throw jersey.error;
  if (!jersey.data) notFound();
  const j = jersey.data;

  return (
    <>
      <PageHeader title="Edit jersey" back={{ href: "/admin/jerseys", label: "Jerseys" }} />
      <Fresh version={`${id} ${j.updated_at}`}>
      <JerseyForm
        id={id}
        slug={j.slug}
        lists={lists}
        categories={categories}
        initial={{
          clubId: j.club_id,
          typeId: j.type_id ?? "",
          seasonId: j.season_id ?? "",
          conditionId: j.condition_id ?? "",
          sizeId: j.size_id ?? "",
          isRetro: j.is_retro,
          price: priceText(j.price_eur),
          salePrice: priceText(j.sale_price_eur),
          status: j.status as Status,
          featured: j.featured,
          playerName: j.player_name ?? "",
          playerNumber: j.player_number ?? "",
          conditionNotesNl: j.condition_notes_nl,
          conditionNotesEn: j.condition_notes_en,
          descriptionNl: j.description_nl,
          descriptionEn: j.description_en,
          categoryIds: j.links.map((l) => l.category_id),
          badgeIds: j.badges.map((b) => b.badge_id),
          images: j.images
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
