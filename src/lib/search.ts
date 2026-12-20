import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import type { Status } from "./catalog";
import { formatPrice, localized } from "./format";
import { imageUrl } from "./images";
import { categoryHref } from "./links";
import type { Suggestions } from "./search-types";
import { SITE_TAG } from "./site-data";
import { publicDb } from "./supabase/public";

/** What the database function "search_suggestions" returns. */
type Found = {
  products: {
    slug: string; name: string; card_number: string | null; status: Status; grade: number | null; price: number | null;
    set_nl: string | null; set_en: string | null; quality_nl: string | null; quality_en: string | null;
    grader_nl: string | null; grader_en: string | null; image: string | null;
  }[];
  categories: { slug: string; name_nl: string; name_en: string; is_set: boolean }[];
};

async function find(query: string): Promise<Found> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const { data, error } = await publicDb().rpc("search_suggestions", { p_query: query });
  if (error) throw new Error(`Searching failed: ${error.message}`);
  return data as Found;
}

/** Everything is ready to show, so the browser needs no rules for prices, grades or languages. */
export async function suggest(query: string, locale: Locale): Promise<Suggestions> {
  const [{ products, categories }, t] = await Promise.all([
    find(query),
    getTranslations({ locale, namespace: "Product" }),
  ]);
  const name = (nl: string | null, en: string | null) => localized(locale, nl ?? "", en ?? "");

  return {
    products: products.map((p) => ({
      href: `/cards/${p.slug}`,
      name: p.name,
      details: [name(p.set_nl, p.set_en), p.card_number].filter(Boolean).join(", "),
      grade: p.grade === null ? null : `${name(p.grader_nl, p.grader_en)} ${p.grade}`.trim(),
      condition: name(p.quality_nl, p.quality_en) || null,
      status: p.status,
      label: p.status !== "available" ? t(p.status) : p.price === null ? t("priceOnRequest") : formatPrice(p.price, locale),
      image: p.image && imageUrl(p.image),
    })),
    categories: categories.map((c) => ({
      href: categoryHref({ slug: c.slug, parentId: c.is_set ? "set" : null }),
      name: name(c.name_nl, c.name_en),
      isSet: c.is_set,
    })),
  };
}
