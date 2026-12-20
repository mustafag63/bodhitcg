import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadCategories } from "./catalog-data";
import type { SiteLink } from "./links";
import type { Database } from "./supabase/types";

export type LinkTargets = { pages: { id: string; name: string }[]; categories: { id: string; name: string }[] };

/** Everything a button or menu item can point to, by name. */
export async function loadLinkTargets(db: SupabaseClient<Database>): Promise<LinkTargets> {
  const [pages, categories] = await Promise.all([
    db.from("pages").select("id, title_nl, title_en").is("deleted_at", null).order("created_at"),
    loadCategories(db),
  ]);
  if (pages.error) throw new Error(pages.error.message);
  return {
    pages: pages.data.map((p) => ({ id: p.id, name: p.title_en || p.title_nl })),
    categories: categories
      .filter((c) => !c.parentId)
      .flatMap((main) => [main, ...categories.filter((c) => c.parentId === main.id)])
      .map((c) => ({ id: c.id, name: `${c.parentId ? "– " : ""}${c.en || c.nl}` })),
  };
}

/** "Category: Graded", for lists in the admin. */
export function describeLink(value: unknown, { pages, categories }: LinkTargets): string {
  const link = value as SiteLink;
  switch (link.type) {
    case "sets":
      return "Opens the list of all sets";
    case "page":
      return `Page: ${pages.find((p) => p.id === link.id)?.name ?? "deleted, so hidden on the site"}`;
    case "category":
      return `Category: ${categories.find((c) => c.id === link.id)?.name.replace("– ", "") ?? "deleted, so hidden on the site"}`;
    case "filter":
      return "Filtered list";
    case "url":
      return link.url;
    default:
      return "No link";
  }
}
