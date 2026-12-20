import type { Locale } from "@/i18n/routing";
import { localized } from "./format";
import { slugify } from "./slug";

export const STATUSES = ["available", "reserved", "sold"] as const;
export type Status = (typeof STATUSES)[number];
export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];

export type Named = { nl: string; en: string };
export type Option = Named & { id: string; slug: string; color: string | null };
export type CategoryRule = "new_in" | "retro" | "sale" | "condition";
export type Category = Named & {
  id: string;
  slug: string;
  parentId: string | null;
  rule: CategoryRule | null;
  ruleOptionId: string | null;
  imagePath: string | null;
  showInMenu: boolean;
  showOnHome: boolean;
  position: number;
};
export type JerseyImage = { path: string; previewPath: string | null; width: number; height: number };
export type Jersey = {
  id: string;
  slug: string;
  club: Named & { id: string; slug: string; parentId: string | null };
  season: Option | null;
  type: Option | null;
  condition: Option | null;
  size: Option | null;
  isRetro: boolean;
  price: number | null;
  salePrice: number | null;
  status: Status;
  featured: boolean;
  playerName: string | null;
  playerNumber: string | null;
  createdAt: string;
  images: JerseyImage[];
  categoryIds: string[];
  badges: Option[];
};

export const nameOf = (item: Named, locale: Locale) => localized(locale, item.nl, item.en);

export function jerseyName(jersey: Pick<Jersey, "club" | "season" | "type">, locale: Locale): string {
  return [jersey.club, jersey.season, jersey.type]
    .filter((part) => part !== null)
    .map((part) => nameOf(part, locale))
    .join(" ");
}

/** What the customer pays, or null for price on request. */
export const currentPrice = (jersey: Pick<Jersey, "price" | "salePrice">) =>
  jersey.salePrice ?? jersey.price;

export function discountPercent(jersey: Pick<Jersey, "price" | "salePrice">): number | null {
  if (!jersey.price || jersey.salePrice === null) return null;
  // Rounding first keeps 75 to 60 at 20 percent instead of 19 after a floating point error.
  const percent = Math.floor(Number(((1 - jersey.salePrice / jersey.price) * 100).toFixed(6)));
  return percent >= 1 ? percent : null;
}

export function isNewIn(jersey: Pick<Jersey, "createdAt">, days: number, now: number): boolean {
  return now - Date.parse(jersey.createdAt) <= days * 86_400_000;
}

type Clock = { newInDays: number; now: number };

export function matchesCategory(jersey: Jersey, category: Category, clock: Clock): boolean {
  switch (category.rule) {
    case "new_in":
      return isNewIn(jersey, clock.newInDays, clock.now);
    case "retro":
      return jersey.isRetro;
    case "sale":
      return jersey.salePrice !== null;
    case "condition":
      return jersey.condition?.id === category.ruleOptionId;
    default:
      return (
        jersey.club.id === category.id ||
        jersey.club.parentId === category.id ||
        jersey.categoryIds.includes(category.id)
      );
  }
}

// Filters ----------------------------------------------------------------------

export const CHOICE_FILTERS = ["club", "season", "type", "size", "condition"] as const;
export type ChoiceFilter = (typeof CHOICE_FILTERS)[number];

export type Filters = Record<ChoiceFilter, string[]> & {
  q: string;
  category: string | null;
  status: Status[];
  retro: boolean;
  min: number | null;
  max: number | null;
  sort: Sort;
};

const isOneOf = <T extends string>(list: readonly T[], value: string | null): value is T =>
  list.includes(value as T);

/** Reads filters from the address. Anything unknown is ignored, so old links keep working. */
export function parseFilters(params: URLSearchParams): Filters {
  const price = (name: string) => {
    const value = params.get(name);
    return value && /^\d{1,6}$/.test(value) ? Number(value) : null;
  };
  const sort = params.get("sort");
  return {
    club: params.getAll("club"),
    season: params.getAll("season"),
    type: params.getAll("type"),
    size: params.getAll("size"),
    condition: params.getAll("condition"),
    q: (params.get("q") ?? "").trim().slice(0, 100),
    category: params.get("category") || null,
    status: params.getAll("status").filter((s) => isOneOf(STATUSES, s)),
    retro: params.get("retro") === "1",
    min: price("min"),
    max: price("max"),
    sort: isOneOf(SORTS, sort) ? sort : "newest",
  };
}

function searchText(jersey: Jersey): string {
  const parts = [jersey.club, jersey.season, jersey.type, jersey.size, ...jersey.badges];
  return slugify(
    [
      ...parts.flatMap((part) => (part ? [part.nl, part.en] : [])),
      jersey.playerName,
      jersey.playerNumber,
      jersey.isRetro ? "retro" : "",
    ].join(" "),
  );
}

export function filterJerseys(
  jerseys: Jersey[],
  filters: Filters,
  context: Clock & { categories: Category[] },
): Jersey[] {
  const category = filters.category
    ? context.categories.find((c) => c.slug === filters.category)
    : undefined;
  if (filters.category && !category) return [];

  const words = slugify(filters.q).split("-").filter(Boolean);
  const picked = (filter: ChoiceFilter, item: { slug: string } | null) =>
    filters[filter].length === 0 || (item !== null && filters[filter].includes(item.slug));

  const found = jerseys.filter((jersey) => {
    const price = currentPrice(jersey);
    return (
      CHOICE_FILTERS.every((filter) => picked(filter, jersey[filter])) &&
      (!category || matchesCategory(jersey, category, context)) &&
      (filters.status.length === 0 || filters.status.includes(jersey.status)) &&
      (!filters.retro || jersey.isRetro) &&
      (filters.min === null || (price !== null && price >= filters.min)) &&
      (filters.max === null || (price !== null && price <= filters.max)) &&
      (words.length === 0 || words.every((word) => searchText(jersey).includes(word)))
    );
  });

  const direction = filters.sort === "price-desc" ? -1 : 1;
  return found.sort((a, b) => {
    const sold = Number(a.status === "sold") - Number(b.status === "sold");
    if (sold) return sold;
    if (filters.sort !== "newest") {
      const [x, y] = [currentPrice(a), currentPrice(b)];
      if (x !== y) return x === null ? 1 : y === null ? -1 : (x - y) * direction;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}
