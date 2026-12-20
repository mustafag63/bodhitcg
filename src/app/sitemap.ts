import type { MetadataRoute } from "next";
import { getProducts, getSite } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";

/** Every page in both languages, for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ pages }, products] = await Promise.all([getSite(), getProducts()]);
  const paths = [
    ...pages.map((p) => (p.systemKey === "home" ? "" : `/${p.slug}`)),
    ...products.map((p) => `/cards/${p.slug}`),
  ];
  const at = (language: string, path: string) => `${siteUrl()}/${language}${path}`;
  return paths.flatMap((path) => {
    const languages = { nl: at("nl", path), en: at("en", path) };
    return [{ url: languages.nl, alternates: { languages } }, { url: languages.en, alternates: { languages } }];
  });
}
