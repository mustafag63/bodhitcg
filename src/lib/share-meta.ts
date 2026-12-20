import "server-only";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { getSite } from "./site-data";
import { siteUrl } from "./site-url";

/**
 * Title, description, language versions and preview picture for one page.
 * "page" is a page from the admin, or "own" when the route draws its own picture.
 */
export async function shareMeta({
  title,
  description,
  path,
  page,
}: {
  title: string;
  description: string;
  path: string;
  page: { slug: string; og_image_path: string | null } | "own" | undefined;
}): Promise<Metadata> {
  const [locale, { settings }] = await Promise.all([getLocale(), getSite()]);
  const at = (language: string) => `${siteUrl()}/${language}${path}`;

  const query = new URLSearchParams({ locale });
  if (page && page !== "own") {
    query.set("page", page.slug);
    // Apps remember a preview by its address, so another picture needs another address.
    const picture = page.og_image_path ?? settings.default_og_image_path;
    if (picture) query.set("v", picture.slice(-13, -5));
  }
  return {
    title,
    description,
    alternates: { canonical: at(locale), languages: { nl: at("nl"), en: at("en"), "x-default": at("nl") } },
    openGraph: {
      title, description, url: at(locale), siteName: settings.site_name, type: "website",
      locale: locale === "nl" ? "nl_NL" : "en_GB",
      ...(page !== "own" && { images: [{ url: `${siteUrl()}/api/share?${query}`, width: 1200, height: 630, alt: title }] }),
    },
    twitter: { card: "summary_large_image" },
  };
}
