import type { Category, Option, Variant } from "./catalog";

// Turns answers from the free TCGdex card database into what the product form needs.
// Only facts about a card are used. Pictures and prices are never copied.

/** The languages the card database can be searched in. Dutch cards are found by their English name. */
export const LOOKUP_LANGUAGES = { en: "English", ja: "Japanese", de: "German", fr: "French" } as const;
export type LookupLanguage = keyof typeof LOOKUP_LANGUAGES;
export const lookupLanguage = (slug?: string): LookupLanguage =>
  slug === "jp" ? "ja" : slug === "de" || slug === "fr" ? slug : "en";

export type LookupResult = { id: string; name: string; number: string; set: string };
export type LookupCard = {
  name: string;
  number: string;
  set: string;
  /** Slug of the era in the starter content, when there is one. */
  eraSlug: string | null;
  era: string;
  rarity: string;
  raritySlug: string | null;
  variants: Variant[];
};

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const noZeros = (number: string) => plain(number).replace(/^([a-z]*)0+(?=\d)/, "$1");

/** "charizard ex 199/165" is a name, a number and the size of the set. */
export function parseCardQuery(query: string) {
  const words: string[] = [];
  let number: string | null = null;
  let total: string | null = null;
  for (const part of query.trim().replace(/\s*\/\s*/g, "/").split(/\s+/).filter(Boolean)) {
    const match = /^#?([a-z]{0,5}\d+[a-z]?)(?:\/([a-z]{0,5}\d+))?$/i.exec(part);
    if (match && !number) [, number, total = null] = match;
    else words.push(part);
  }
  return { words, number, total };
}

export const matchesWords = (name: string, words: string[]) => words.every((word) => plain(name).includes(plain(word)));
export const sameNumber = (a: string, b: string) => noZeros(a) === noZeros(b);

/** The number as printed: "006/165", "TG05/TG30", and only "SWSH020" on promos. */
export function printedNumber(localId: string, set: { name: string; official: number }): string {
  if (!set.official || /promo/i.test(set.name)) return localId;
  const [, letters, digits] = /^([A-Za-z]*)(\d+)/.exec(localId) ?? [];
  if (!digits) return localId;
  // Modern sets print both halves with the same number of digits.
  const total = digits.startsWith("0") || digits.length === 3 ? String(set.official).padStart(digits.length, "0") : String(set.official);
  return `${localId}/${letters}${total}`;
}

const ERAS: Record<string, string> = {
  me: "mega-evolution", sv: "scarlet-violet", swsh: "sword-shield", sm: "sun-moon", xy: "xy",
  base: "vintage", gym: "vintage", neo: "vintage", lc: "vintage", ecard: "vintage",
};
export const eraSlug = (seriesId: string) => ERAS[seriesId] ?? null;

const RARITIES: Record<string, string> = {
  common: "common", uncommon: "uncommon", rare: "rare", "holo rare": "holo-rare", "rare holo": "holo-rare",
  "double rare": "double-rare", "ultra rare": "ultra-rare", "illustration rare": "illustration-rare",
  "special illustration rare": "special-illustration-rare", "hyper rare": "hyper-secret-rare",
  "secret rare": "hyper-secret-rare", "mega hyper rare": "hyper-secret-rare", promo: "promo",
};

type Versions = { holo?: boolean; normal?: boolean; reverse?: boolean };

/** Only certain when the card was printed in one version. Otherwise the owner has to look. */
export function certainVariants({ holo, normal, reverse }: Versions): Variant[] {
  if (holo && !normal && !reverse) return ["holo"];
  if (reverse && !normal && !holo) return ["reverse-holo"];
  return [];
}

export function raritySlug(rarity: string, versions: Versions): string | null {
  const slug = RARITIES[rarity.toLowerCase()] ?? null;
  // Older holo cards are listed as plain "Rare".
  return slug === "rare" && certainVariants(versions)[0] === "holo" ? "holo-rare" : slug;
}

const sameName = (item: { nl: string; en: string }, name: string) =>
  [item.nl, item.en].some((own) => own && plain(own).replace(/[^\p{L}\p{N}]/gu, "") === plain(name).replace(/[^\p{L}\p{N}]/gu, ""));

/** Looks the card up in the owner's own sets and lists, which may have been renamed. */
export function matchOwnLists(card: LookupCard, categories: Category[], rarities: Option[]) {
  const own = categories.filter((c) => !c.rule);
  const era = own.find((c) => !c.parentId && (c.slug === card.eraSlug || sameName(c, card.era)));
  const sets = own.filter((c) => c.parentId && sameName(c, card.set));
  return {
    era,
    set: sets.find((c) => c.parentId === era?.id) ?? sets[0],
    rarity:
      rarities.find((r) => r.slug === card.raritySlug) ?? rarities.find((r) => card.rarity && sameName(r, card.rarity)),
  };
}
