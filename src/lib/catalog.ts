import type { Locale } from "@/i18n/routing";
import { localized } from "./format";
import { slugify } from "./slug";

export const STATUSES = ["available", "reserved", "sold"] as const;
export type Status = (typeof STATUSES)[number];
export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];
export const VARIANTS = ["holo", "reverse-holo", "first-edition", "shadowless"] as const;
export type Variant = (typeof VARIANTS)[number];

/** What kind of form a product type uses. The owner can rename types and add new ones. */
export const FORMS = ["single", "graded", "sealed", "lot"] as const;
export type ProductForm = (typeof FORMS)[number];

/** Which details belong to which kind of product. Used by the form and again when saving. */
export const FORM_FIELDS: Record<
  ProductForm,
  { setRequired: boolean; card: boolean; condition: boolean; grading: boolean; sealedKind: boolean }
> = {
  single: { setRequired: true, card: true, condition: true, grading: false, sealedKind: false },
  graded: { setRequired: true, card: true, condition: false, grading: true, sealedKind: false },
  sealed: { setRequired: false, card: false, condition: false, grading: false, sealedKind: true },
  lot: { setRequired: false, card: false, condition: false, grading: false, sealedKind: false },
};

export type Named = { nl: string; en: string };
export type Option = Named & { id: string; slug: string; color: string | null; form: ProductForm | null };
export const CATEGORY_RULES = ["new_in", "sale", "type", "language"] as const;
export type CategoryRule = (typeof CATEGORY_RULES)[number];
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
export type ProductImage = { path: string; previewPath: string | null; width: number; height: number };
export type Product = {
  id: string;
  slug: string;
  name: string;
  type: Option;
  set: (Named & { id: string; slug: string; parentId: string | null }) | null;
  number: string | null;
  language: Option | null;
  rarity: Option | null;
  condition: Option | null;
  kind: Option | null;
  grader: Option | null;
  grade: number | null;
  certNumber: string | null;
  variants: Variant[];
  quantity: number;
  reserved: number;
  status: Status;
  price: number | null;
  salePrice: number | null;
  featured: boolean;
  createdAt: string;
  images: ProductImage[];
  categoryIds: string[];
  badges: Option[];
};

export const nameOf = (item: Named, locale: Locale) => localized(locale, item.nl, item.en);
export const formOf = (product: Pick<Product, "type">): ProductForm => product.type.form ?? "single";

/** "PSA 10", or null when the card is not graded. */
export function gradeLabel(product: Pick<Product, "grader" | "grade">, locale: Locale): string | null {
  if (product.grade === null) return null;
  return [product.grader && nameOf(product.grader, locale), product.grade].filter(Boolean).join(" ");
}

/** Everything needed to recognise one item: "Charizard ex 199/165 (151) PSA 10". */
export function productName(
  product: Pick<Product, "name" | "number" | "set" | "grader" | "grade">,
  locale: Locale,
): string {
  return [product.name, product.number, product.set && `(${nameOf(product.set, locale)})`, gradeLabel(product, locale)]
    .filter(Boolean)
    .join(" ");
}

/** How many a customer can still ask for. */
export const freeStock = (product: Pick<Product, "quantity" | "reserved">) =>
  Math.max(0, product.quantity - product.reserved);

/** What the customer pays, or null for price on request. */
export const currentPrice = (product: Pick<Product, "price" | "salePrice">) =>
  product.salePrice ?? product.price;

export function discountPercent(product: Pick<Product, "price" | "salePrice">): number | null {
  if (!product.price || product.salePrice === null) return null;
  // Rounding first keeps 75 to 60 at 20 percent instead of 19 after a floating point error.
  const percent = Math.floor(Number(((1 - product.salePrice / product.price) * 100).toFixed(6)));
  return percent >= 1 ? percent : null;
}

export function isNewIn(product: Pick<Product, "createdAt">, days: number, now: number): boolean {
  return now - Date.parse(product.createdAt) <= days * 86_400_000;
}

type Clock = { newInDays: number; now: number };

export function matchesCategory(product: Product, category: Category, clock: Clock): boolean {
  switch (category.rule) {
    case "new_in":
      return isNewIn(product, clock.newInDays, clock.now);
    case "sale":
      return product.salePrice !== null;
    case "type":
      return product.type.id === category.ruleOptionId;
    case "language":
      return product.language?.id === category.ruleOptionId;
    default:
      return (
        product.set?.id === category.id ||
        product.set?.parentId === category.id ||
        product.categoryIds.includes(category.id)
      );
  }
}

// Filters ----------------------------------------------------------------------

export const CHOICE_FILTERS = ["set", "type", "kind", "language", "rarity", "condition", "grader"] as const;
export type ChoiceFilter = (typeof CHOICE_FILTERS)[number];

export type Filters = Record<ChoiceFilter, string[]> & {
  q: string;
  category: string | null;
  grade: number[];
  variant: Variant[];
  status: Status[];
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
    set: params.getAll("set"),
    type: params.getAll("type"),
    kind: params.getAll("kind"),
    language: params.getAll("language"),
    rarity: params.getAll("rarity"),
    condition: params.getAll("condition"),
    grader: params.getAll("grader"),
    q: (params.get("q") ?? "").trim().slice(0, 100),
    category: params.get("category") || null,
    grade: params.getAll("grade").filter((g) => /^\d{1,2}(\.\d)?$/.test(g)).map(Number),
    variant: params.getAll("variant").filter((v) => isOneOf(VARIANTS, v)),
    status: params.getAll("status").filter((s) => isOneOf(STATUSES, s)),
    min: price("min"),
    max: price("max"),
    sort: isOneOf(SORTS, sort) ? sort : "newest",
  };
}

const VARIANT_WORDS: Record<Variant, string> = {
  holo: "holo",
  "reverse-holo": "reverse holo",
  "first-edition": "1st first edition",
  shadowless: "shadowless",
};

function searchWords(product: Product): string[] {
  const parts = [
    product.set, product.type, product.kind, product.language, product.rarity, product.condition, product.grader,
    ...product.badges,
  ];
  const text = [
    product.name,
    product.number,
    product.grade,
    product.certNumber,
    ...product.variants.map((v) => VARIANT_WORDS[v]),
    ...parts.flatMap((part) => (part ? [part.nl, part.en] : [])),
  ].join(" ");
  return slugify(text).split("-");
}

/** "004/102" and "4/102" are the same card number. */
const plainNumber = (text: string) => text.toLowerCase().replace(/\s/g, "").replace(/(^|\/)([a-z]*)0+(?=\d)/g, "$1$2");

/** "loose" also accepts the first part of a card number that is not finished yet: "199/16". */
function matchesSearch(product: Product, query: string, loose: boolean): boolean {
  const words = searchWords(product);
  return query.split(/\s+/).every((part) => {
    // Something like 199/165 is a card number, and has to be that exact card.
    if (/^#?[a-z]*\d+\/[a-z]*\d*$/i.test(part)) {
      const wanted = plainNumber(part.replace("#", ""));
      const number = plainNumber(product.number ?? "");
      return loose || wanted.endsWith("/") ? number.startsWith(wanted) : number === wanted;
    }
    return slugify(part)
      .split("-")
      .filter(Boolean)
      .every((word) =>
        // A number matches from its start, so "4" does not find card 14.
        /^\d+$/.test(word)
          ? words.some((w) => w.replace(/^0+(?=\d)/, "").startsWith(word.replace(/^0+(?=\d)/, "")))
          : words.some((w) => w.includes(word)),
      );
  });
}

export function filterProducts(
  products: Product[],
  filters: Filters,
  context: Clock & { categories: Category[] },
): Product[] {
  const category = filters.category
    ? context.categories.find((c) => c.slug === filters.category)
    : undefined;
  if (filters.category && !category) return [];

  const picked = (filter: ChoiceFilter, item: { slug: string } | null) =>
    filters[filter].length === 0 || (item !== null && filters[filter].includes(item.slug));

  const search = (loose: boolean) => products.filter((product) => {
    const price = currentPrice(product);
    return (
      CHOICE_FILTERS.every((filter) => picked(filter, product[filter])) &&
      (!category || matchesCategory(product, category, context)) &&
      (filters.grade.length === 0 || (product.grade !== null && filters.grade.includes(product.grade))) &&
      (filters.variant.length === 0 || filters.variant.some((v) => product.variants.includes(v))) &&
      (filters.status.length === 0 || filters.status.includes(product.status)) &&
      (filters.min === null || (price !== null && price >= filters.min)) &&
      (filters.max === null || (price !== null && price <= filters.max)) &&
      (!filters.q || matchesSearch(product, filters.q, loose))
    );
  });
  const exact = search(false);
  const found = exact.length || !filters.q ? exact : search(true);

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
