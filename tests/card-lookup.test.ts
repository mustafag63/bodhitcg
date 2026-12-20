import { describe, expect, it } from "vitest";
import {
  certainVariants, type LookupCard, matchesWords, matchOwnLists, parseCardQuery, printedNumber, raritySlug, sameNumber,
} from "@/lib/card-lookup";
import type { Category, Option } from "@/lib/catalog";

describe("parseCardQuery", () => {
  it("splits a name from a number", () => {
    expect(parseCardQuery("charizard ex 199/165")).toEqual({ words: ["charizard", "ex"], number: "199", total: "165" });
    expect(parseCardQuery("4 / 102 Charizard")).toEqual({ words: ["Charizard"], number: "4", total: "102" });
    expect(parseCardQuery("#TG05/TG30")).toEqual({ words: [], number: "TG05", total: "TG30" });
    expect(parseCardQuery("リザードン")).toEqual({ words: ["リザードン"], number: null, total: null });
  });
});

it("compares names without accents and numbers without zeros", () => {
  expect(matchesWords("Flabébé", ["flabebe"])).toBe(true);
  expect(matchesWords("Charizard ex", ["ex", "char"])).toBe(true);
  expect(matchesWords("Charizard", ["ex"])).toBe(false);
  expect(sameNumber("006", "6")).toBe(true);
  expect(sameNumber("TG05", "tg5")).toBe(true);
  expect(sameNumber("60", "6")).toBe(false);
});

it("writes the number as it is printed", () => {
  expect(printedNumber("4", { name: "Base Set", official: 102 })).toBe("4/102");
  expect(printedNumber("199", { name: "151", official: 165 })).toBe("199/165");
  expect(printedNumber("006", { name: "Paldean Fates", official: 91 })).toBe("006/091");
  expect(printedNumber("GG05", { name: "Galarian Gallery", official: 70 })).toBe("GG05/GG70");
  expect(printedNumber("SWSH020", { name: "SWSH Black Star Promos", official: 307 })).toBe("SWSH020");
});

it("only fills in what is certain", () => {
  expect(certainVariants({ holo: true, normal: false, reverse: false })).toEqual(["holo"]);
  expect(certainVariants({ holo: true, normal: false, reverse: true })).toEqual([]);
  expect(raritySlug("Rare", { holo: true })).toBe("holo-rare");
  expect(raritySlug("Rare", { normal: true, reverse: true })).toBe("rare");
  expect(raritySlug("Special illustration rare", {})).toBe("special-illustration-rare");
  expect(raritySlug("Amazing Rare", {})).toBeNull();
});

it("finds the owner's own set, era and rarity, also after renaming", () => {
  const category = (id: string, nl: string, parentId: string | null = null): Category => ({
    id, slug: id, nl, en: "", parentId, rule: null, ruleOptionId: null, imagePath: null, showInMenu: true, showOnHome: false, position: 0,
  });
  const option = (slug: string, nl: string): Option => ({ id: slug, slug, nl, en: "", color: null, form: null });
  const own = [category("scarlet-violet", "S&V tijdperk"), category("s1", "151", "scarlet-violet")];
  const card: LookupCard = {
    name: "x", number: "1", set: "151", era: "Scarlet & Violet", eraSlug: "scarlet-violet", rarity: "Amazing Rare", raritySlug: null, variants: [],
  };
  const found = matchOwnLists(card, own, [option("rare", "Rare"), option("item-9", "Amazing rare")]);
  expect([found.era?.id, found.set?.id, found.rarity?.slug]).toEqual(["scarlet-violet", "s1", "item-9"]);
  expect(matchOwnLists({ ...card, set: "Jungle" }, own, []).set).toBeUndefined();
});
