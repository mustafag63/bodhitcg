import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type Category, type Jersey, matchesCategory } from "./catalog";
import { loadCategories, loadJerseys, loadLists } from "./catalog-data";
import { type DisplayFont, type Theme } from "./theme";
import { publicDb } from "./supabase/public";

/**
 * Everything the public site reads. Cached until the owner saves something in the admin,
 * which clears this tag. The hourly refresh keeps "new in" correct in between.
 */
export const SITE_TAG = "site";

export async function getSite() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const db = publicDb();
  const [settings, menu, columns, links, pages, categories] = await Promise.all([
    db.from("site_settings").select("*").single(),
    db.from("menu_items").select("*").order("position"),
    db.from("footer_columns").select("*").order("position"),
    db.from("footer_links").select("*").order("position"),
    db
      .from("pages")
      .select("id, slug, system_key, title_nl, title_en, meta_title_nl, meta_title_en, meta_description_nl, meta_description_en"),
    loadCategories(db),
  ]);
  const error = settings.error ?? menu.error ?? columns.error ?? links.error ?? pages.error;
  if (error) throw new Error(`Loading the site failed: ${error.message}`);

  const s = settings.data!;
  const theme: Theme = { accent: s.accent_color, displayFont: s.display_font as DisplayFont };
  return {
    settings: s,
    theme,
    menu: menu.data!,
    footer: columns.data!.map((column) => ({
      ...column,
      links: links.data!.filter((link) => link.column_id === column.id),
    })),
    pages: pages.data!.map((page) => ({ ...page, systemKey: page.system_key })),
    categories,
  };
}

export async function getJerseys(): Promise<Jersey[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return loadJerseys(publicDb());
}

export async function getLists() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return loadLists(publicDb());
}

/** The moment "new in" is measured from. Cached, so pages can still be prepared in advance. */
export async function getNow(): Promise<number> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return Date.now();
}

export async function getJersey(slug: string) {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const jersey = (await getJerseys()).find((j) => j.slug === slug);
  if (!jersey) return null;
  const { data, error } = await publicDb()
    .from("jerseys")
    .select("condition_notes_nl, condition_notes_en, description_nl, description_en")
    .eq("id", jersey.id)
    .maybeSingle();
  if (error) throw new Error(`Loading the jersey failed: ${error.message}`);
  if (!data) return null;
  return {
    ...jersey,
    notes: { nl: data.condition_notes_nl, en: data.condition_notes_en },
    description: { nl: data.description_nl, en: data.description_en },
  };
}

export type CompetitionGroup = { category: Category; clubs: Category[] };

/** The competitions menu: leagues and countries with the clubs that have jerseys right now. */
export async function getCompetitions(): Promise<CompetitionGroup[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const [{ categories }, jerseys] = await Promise.all([getSite(), getJerseys()]);
  const clock = { newInDays: 0, now: 0 };
  const visible = categories.filter(
    (c) => !c.rule && c.showInMenu && jerseys.some((j) => matchesCategory(j, c, clock)),
  );
  return visible
    .filter((c) => !c.parentId)
    .map((category) => ({ category, clubs: visible.filter((c) => c.parentId === category.id) }));
}
