import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, CategoryRule, Option, Product, ProductForm, Status, Variant } from "./catalog";
import type { Database } from "./supabase/types";

type Db = SupabaseClient<Database>;

const OPTION = "id, slug, name_nl, name_en, color, form";
const PRODUCT = `
  id, slug, name, card_number, grade, cert_number, is_holo, is_reverse_holo, is_first_edition, is_shadowless,
  quantity, reserved_quantity, status, price_eur, sale_price_eur, featured, created_at,
  set:categories!products_set_id_fkey(id, slug, name_nl, name_en, parent_id),
  type:list_options!products_type_id_fkey(${OPTION}),
  language:list_options!products_language_id_fkey(${OPTION}),
  rarity:list_options!products_rarity_id_fkey(${OPTION}),
  condition:list_options!products_condition_id_fkey(${OPTION}),
  kind:list_options!products_sealed_kind_id_fkey(${OPTION}),
  grader:list_options!products_grader_id_fkey(${OPTION}),
  images:product_images(storage_path, preview_path, width, height, position),
  links:product_categories(category_id),
  badges:product_badges(badge:list_options(${OPTION}))
` as const;

type OptionRow = {
  id: string; slug: string; name_nl: string; name_en: string; color: string | null; form: string | null;
};
const toOption = (row: OptionRow): Option => ({
  id: row.id, slug: row.slug, nl: row.name_nl, en: row.name_en, color: row.color, form: row.form as ProductForm | null,
});

type VariantRow = { is_holo: boolean; is_reverse_holo: boolean; is_first_edition: boolean; is_shadowless: boolean };
export const toVariants = (row: VariantRow): Variant[] => [
  ...(row.is_holo ? (["holo"] as const) : []),
  ...(row.is_reverse_holo ? (["reverse-holo"] as const) : []),
  ...(row.is_first_edition ? (["first-edition"] as const) : []),
  ...(row.is_shadowless ? (["shadowless"] as const) : []),
];

/** All products that are not in the trash, newest first. */
export async function loadProducts(db: Db): Promise<Product[]> {
  const PAGE = 1000; // The most rows the database returns at once.
  const products: Product[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("products")
      .select(PRODUCT)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Loading products failed: ${error.message}`);

    for (const row of data) {
      if (!row.type) continue;
      products.push({
        id: row.id,
        slug: row.slug,
        name: row.name,
        type: toOption(row.type),
        set: row.set && {
          id: row.set.id, slug: row.set.slug, nl: row.set.name_nl, en: row.set.name_en, parentId: row.set.parent_id,
        },
        number: row.card_number,
        language: row.language && toOption(row.language),
        rarity: row.rarity && toOption(row.rarity),
        condition: row.condition && toOption(row.condition),
        kind: row.kind && toOption(row.kind),
        grader: row.grader && toOption(row.grader),
        grade: row.grade,
        certNumber: row.cert_number,
        variants: toVariants(row),
        quantity: row.quantity,
        reserved: row.reserved_quantity,
        status: row.status as Status,
        price: row.price_eur,
        salePrice: row.sale_price_eur,
        featured: row.featured,
        createdAt: row.created_at,
        images: row.images
          .toSorted((a, b) => a.position - b.position)
          .map((i) => ({ path: i.storage_path, previewPath: i.preview_path, width: i.width, height: i.height })),
        categoryIds: row.links.map((l) => l.category_id),
        badges: row.badges.flatMap((b) => (b.badge ? [toOption(b.badge)] : [])),
      });
    }
    if (data.length < PAGE) return products;
  }
}

export async function loadCategories(db: Db): Promise<Category[]> {
  const { data, error } = await db
    .from("categories")
    .select("*")
    .is("deleted_at", null)
    .order("position")
    .order("name_nl");
  if (error) throw new Error(`Loading categories failed: ${error.message}`);
  return data.map((row) => ({
    id: row.id, slug: row.slug, nl: row.name_nl, en: row.name_en, parentId: row.parent_id,
    rule: row.rule as CategoryRule | null, ruleOptionId: row.rule_option_id, imagePath: row.image_path,
    showInMenu: row.show_in_menu, showOnHome: row.show_on_home, position: row.position,
  }));
}

export const LISTS = ["type", "sealed_kind", "language", "rarity", "condition", "grader", "badge"] as const;
export type ListName = (typeof LISTS)[number];
export type Lists = Record<ListName, Option[]>;

export async function loadLists(db: Db): Promise<Lists> {
  const { data, error } = await db
    .from("list_options")
    .select(`list, ${OPTION}`)
    .is("deleted_at", null)
    .order("position")
    .order("name_nl");
  if (error) throw new Error(`Loading lists failed: ${error.message}`);
  const lists: Lists = { type: [], sealed_kind: [], language: [], rarity: [], condition: [], grader: [], badge: [] };
  for (const row of data) lists[row.list as ListName].push(toOption(row));
  return lists;
}
