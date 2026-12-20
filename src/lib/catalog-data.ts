import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, CategoryRule, Jersey, Option, Status } from "./catalog";
import type { Database } from "./supabase/types";

type Db = SupabaseClient<Database>;

const OPTION = "id, slug, name_nl, name_en, color";
const JERSEY = `
  id, slug, is_retro, price_eur, sale_price_eur, status, featured, player_name, player_number, created_at,
  club:categories!jerseys_club_id_fkey(id, slug, name_nl, name_en, parent_id),
  season:list_options!jerseys_season_id_fkey(${OPTION}),
  type:list_options!jerseys_type_id_fkey(${OPTION}),
  condition:list_options!jerseys_condition_id_fkey(${OPTION}),
  size:list_options!jerseys_size_id_fkey(${OPTION}),
  images:jersey_images(storage_path, preview_path, width, height, position),
  links:jersey_categories(category_id),
  badges:jersey_badges(badge:list_options(${OPTION}))
` as const;

type OptionRow = { id: string; slug: string; name_nl: string; name_en: string; color: string | null };
const toOption = (row: OptionRow): Option => ({
  id: row.id, slug: row.slug, nl: row.name_nl, en: row.name_en, color: row.color,
});

/** All jerseys that are not in the trash, newest first. */
export async function loadJerseys(db: Db): Promise<Jersey[]> {
  const PAGE = 1000; // The most rows the database returns at once.
  const jerseys: Jersey[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("jerseys")
      .select(JERSEY)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Loading jerseys failed: ${error.message}`);

    for (const row of data) {
      if (!row.club) continue;
      jerseys.push({
        id: row.id,
        slug: row.slug,
        club: {
          id: row.club.id, slug: row.club.slug, nl: row.club.name_nl, en: row.club.name_en,
          parentId: row.club.parent_id,
        },
        season: row.season && toOption(row.season),
        type: row.type && toOption(row.type),
        condition: row.condition && toOption(row.condition),
        size: row.size && toOption(row.size),
        isRetro: row.is_retro,
        price: row.price_eur,
        salePrice: row.sale_price_eur,
        status: row.status as Status,
        featured: row.featured,
        playerName: row.player_name,
        playerNumber: row.player_number,
        createdAt: row.created_at,
        images: row.images
          .toSorted((a, b) => a.position - b.position)
          .map((i) => ({ path: i.storage_path, previewPath: i.preview_path, width: i.width, height: i.height })),
        categoryIds: row.links.map((l) => l.category_id),
        badges: row.badges.flatMap((b) => (b.badge ? [toOption(b.badge)] : [])),
      });
    }
    if (data.length < PAGE) return jerseys;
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

export const LISTS = ["type", "condition", "size", "season", "badge"] as const;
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
  const lists: Lists = { type: [], condition: [], size: [], season: [], badge: [] };
  for (const row of data) lists[row.list as ListName].push(toOption(row));
  return lists;
}
