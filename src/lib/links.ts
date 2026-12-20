import { z } from "zod";

/** The one shape for every link in menus, slides, sections and the footer. */
export const linkSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }),
  z.object({ type: z.literal("sets") }),
  z.object({ type: z.literal("category"), id: z.uuid() }),
  z.object({ type: z.literal("page"), id: z.uuid() }),
  z.object({ type: z.literal("filter"), query: z.string().max(500) }),
  z.object({ type: z.literal("url"), url: z.url({ protocol: /^(https?|mailto|tel)$/, error: "Enter a full web address, such as https://example.com." }) }),
]);
export type SiteLink = z.infer<typeof linkSchema>;

export type LinkContext = {
  categories: { id: string; slug: string; parentId: string | null }[];
  pages: { id: string; slug: string; systemKey: string | null }[];
};
export type ResolvedLink = { href: string; external: boolean };

export function categoryHref(category: { slug: string; parentId: string | null }): string {
  return `/cards?${category.parentId ? "set" : "category"}=${category.slug}`;
}

/** Null when there is nothing to link to, so the item is left out instead of broken. */
export function resolveLink(link: unknown, { categories, pages }: LinkContext): ResolvedLink | null {
  const parsed = linkSchema.safeParse(link);
  if (!parsed.success) return null;
  const target = parsed.data;

  switch (target.type) {
    case "category": {
      const category = categories.find((c) => c.id === target.id);
      return category ? { href: categoryHref(category), external: false } : null;
    }
    case "page": {
      const page = pages.find((p) => p.id === target.id);
      if (!page) return null;
      return { href: page.systemKey === "home" ? "/" : `/${page.slug}`, external: false };
    }
    case "filter":
      return { href: `/cards?${new URLSearchParams(target.query)}`, external: false };
    case "url":
      return { href: target.url, external: true };
    default:
      return null;
  }
}
