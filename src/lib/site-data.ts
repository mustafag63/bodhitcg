import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type Category, type Product, matchesCategory } from "./catalog";
import { loadCategories, loadProducts, loadLists } from "./catalog-data";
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
      .select("id, slug, system_key, title_nl, title_en, meta_title_nl, meta_title_en, meta_description_nl, meta_description_en, og_image_path"),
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

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return loadProducts(publicDb());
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

export async function getProduct(slug: string) {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const product = (await getProducts()).find((p) => p.slug === slug);
  if (!product) return null;
  const { data, error } = await publicDb()
    .from("products")
    .select("condition_notes_nl, condition_notes_en, description_nl, description_en")
    .eq("id", product.id)
    .maybeSingle();
  if (error) throw new Error(`Loading the product failed: ${error.message}`);
  if (!data) return null;
  return {
    ...product,
    notes: { nl: data.condition_notes_nl, en: data.condition_notes_en },
    description: { nl: data.description_nl, en: data.description_en },
  };
}

export type SetGroup = { category: Category; sets: Category[] };

/** The sets menu: every era or series with the sets that have products right now. */
export async function getSets(): Promise<SetGroup[]> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const [{ categories }, products] = await Promise.all([getSite(), getProducts()]);
  const clock = { newInDays: 0, now: 0 };
  const visible = categories.filter(
    (c) => !c.rule && c.showInMenu && products.some((p) => matchesCategory(p, c, clock)),
  );
  return visible
    .filter((c) => !c.parentId)
    .map((category) => ({ category, sets: visible.filter((c) => c.parentId === category.id) }));
}

/** The homepage as the owner arranged it. */
export async function getHome() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const db = publicDb();
  const [sections, slides] = await Promise.all([
    db.from("home_sections").select("*").order("position"),
    db.from("hero_slides").select("*").order("position"),
  ]);
  const error = sections.error ?? slides.error;
  if (error) throw new Error(`Loading the homepage failed: ${error.message}`);
  return { sections: sections.data!, slides: slides.data! };
}

/** A page the owner wrote. The homepage and the overview have their own code. */
export async function getPage(slug: string) {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const { data, error } = await publicDb().from("pages").select("*").eq("slug", slug).is("system_key", null).maybeSingle();
  if (error) throw new Error(`Loading the page failed: ${error.message}`);
  return data;
}
