import { describe, expect, it } from "vitest";
import { fitToForm, type ProductInput, productInput } from "@/lib/admin-input";
import {
  type Category, discountPercent, filterProducts, freeStock, isNewIn, matchesCategory, type Option,
  parseFilters, type Product, productName,
} from "@/lib/catalog";
import { parsePrice } from "@/lib/format";

const option = (slug: string, nl = slug, en = "", form: Option["form"] = null): Option => ({
  id: `o-${slug}`, slug, nl, en, color: null, form,
});
const category = (slug: string, extra: Partial<Category> = {}): Category => ({
  id: `c-${slug}`, slug, nl: slug, en: "", parentId: null, rule: null, ruleOptionId: null,
  imagePath: null, showInMenu: true, showOnHome: false, position: 0, ...extra,
});

const era = category("scarlet-violet");
const set = category("151", { parentId: era.id });
const vintage = category("base-set", { nl: "Base Set", parentId: "c-vintage" });
const now = Date.parse("2026-12-20T12:00:00Z");

const product = (slug: string, extra: Partial<Product> = {}): Product => ({
  id: slug, slug, name: "Charizard ex", type: option("single", "Losse kaart", "Single card", "single"), set,
  number: "199/165", language: option("en", "Engels", "English"), rarity: option("double-rare"),
  condition: option("near-mint"), kind: null, grader: null, grade: null, certNumber: null, variants: [],
  quantity: 1, reserved: 0, status: "available", price: 50, salePrice: null, featured: false,
  createdAt: "2026-12-01T12:00:00Z", images: [], categoryIds: [], badges: [], ...extra,
});
const slab = { type: option("graded", "Gegradeerd", "Graded", "graded"), condition: null, grader: option("psa", "PSA"), grade: 10 };

const run = (list: Product[], query: string) =>
  filterProducts(list, parseFilters(new URLSearchParams(query)), { categories: [era, set, vintage], newInDays: 14, now })
    .map((p) => p.slug);

it("names a product so that one item can be recognised", () => {
  expect(productName(product("a"), "nl")).toBe("Charizard ex 199/165 (151)");
  expect(productName(product("a", slab), "en")).toBe("Charizard ex 199/165 (151) PSA 10");
  expect(productName(product("a", { ...slab, grade: 9.5, grader: null }), "en")).toBe("Charizard ex 199/165 (151) 9.5");
  expect(productName(product("a", { name: "Booster box", number: null, set: null }), "en")).toBe("Booster box");
});

it("counts only what is not reserved as free", () => {
  expect(freeStock({ quantity: 3, reserved: 1 })).toBe(2);
  expect(freeStock({ quantity: 1, reserved: 1 })).toBe(0);
});

it("rounds a discount down, so it never promises too much", () => {
  expect(discountPercent({ price: 75, salePrice: 59 })).toBe(21);
  expect(discountPercent({ price: 50, salePrice: null })).toBeNull();
  expect(discountPercent({ price: 100, salePrice: 99.9 })).toBeNull();
});

it("marks products as new for the chosen number of days", () => {
  expect(isNewIn({ createdAt: "2026-12-07T12:00:00Z" }, 14, now)).toBe(true);
  expect(isNewIn({ createdAt: "2026-12-05T12:00:00Z" }, 14, now)).toBe(false);
});

it("covers the set, its era, extra categories and automatic ones", () => {
  const clock = { newInDays: 14, now };
  const p = product("a", { ...slab, salePrice: 40, categoryIds: ["c-gifts"], language: option("jp") });
  const matches = (c: Category) => matchesCategory(p, c, clock);
  expect([set, era, category("gifts")].map(matches)).toEqual([true, true, true]);
  expect(matches(category("other"))).toBe(false);
  expect(matches(category("sale", { rule: "sale" }))).toBe(true);
  expect(matches(category("graded", { rule: "type", ruleOptionId: "o-graded" }))).toBe(true);
  expect(matches(category("sealed", { rule: "type", ruleOptionId: "o-sealed" }))).toBe(false);
  expect(matches(category("japanese", { rule: "language", ruleOptionId: "o-jp" }))).toBe(true);
  expect(matches(category("new", { rule: "new_in" }))).toBe(false);
  expect(matchesCategory(product("no-set", { set: null }), era, clock)).toBe(false);
});

describe("filterProducts", () => {
  const list = [
    product("old", { createdAt: "2026-01-01T00:00:00Z", price: 20, number: "004/102", set: vintage, name: "Vuurdraak", variants: ["holo", "shadowless"] }),
    product("sold", { status: "sold", quantity: 0, createdAt: "2026-12-19T00:00:00Z", price: 10 }),
    product("sale", { price: 90, salePrice: 60, createdAt: "2026-06-01T00:00:00Z", number: "44/102", variants: ["reverse-holo"] }),
    product("slab", { ...slab, name: "Flabébé", number: "TG05/TG30", price: null, certNumber: "81234567", createdAt: "2026-07-01T00:00:00Z" }),
  ];

  it("shows newest first, with sold products at the end", () => {
    expect(run(list, "")).toEqual(["slab", "sale", "old", "sold"]);
  });
  it("sorts by the price people pay, with price on request after the priced ones", () => {
    expect(run(list, "sort=price-asc")).toEqual(["old", "sale", "slab", "sold"]);
    expect(run(list, "sort=price-desc")).toEqual(["sale", "old", "slab", "sold"]);
  });
  it("combines filters, and treats choices within one filter as either-or", () => {
    expect(run(list, "set=151&set=base-set&type=single")).toEqual(["sale", "old", "sold"]);
    expect(run(list, "category=scarlet-violet&status=available")).toEqual(["slab", "sale"]);
    expect(run(list, "grader=psa&grade=10")).toEqual(["slab"]);
    expect(run(list, "grader=psa&grade=9.5")).toEqual([]);
    expect(run(list, "variant=shadowless")).toEqual(["old"]);
    expect(run(list, "variant=holo&variant=reverse-holo")).toEqual(["sale", "old"]);
  });
  it("uses the sale price for a price range and leaves out price on request", () => {
    expect(run(list, "min=50&max=70")).toEqual(["sale"]);
  });
  it("finds a card by name, in any word order and without accents", () => {
    expect(run(list, "q=flabebe")).toEqual(["slab"]);
    expect(run(list, "q=ex+CHARI")).toEqual(["sale", "sold"]);
    expect(run(list, "q=psa+10")).toEqual(["slab"]);
    expect(run(list, "q=81234567")).toEqual(["slab"]);
  });
  it("finds exactly the right card by number", () => {
    expect(run(list, "q=4/102")).toEqual(["old"]);
    expect(run(list, "q=004/102")).toEqual(["old"]);
    expect(run(list, "q=%23199/165")).toEqual(["sold"]);
    expect(run(list, "q=199/")).toEqual(["sold"]);
    expect(run(list, "q=tg5/tg30")).toEqual(["slab"]);
    expect(run(list, "q=charizard+44")).toEqual(["sale"]);
    expect(run(list, "q=99")).toEqual([]);
    // Not finished typing. Only when nothing fits exactly.
    expect(run(list, "q=199/16")).toEqual(["sold"]);
  });
  it("shows nothing for an unknown category and ignores broken values", () => {
    expect(run(list, "category=nope")).toEqual([]);
    expect(run(list, "min=abc&sort=drop&status=x&variant=y&grade=z")).toHaveLength(4);
  });
});

describe("saving a product", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const input: ProductInput = {
    name: "Charizard ex", typeId: id, setId: id, cardNumber: "199/165", languageId: id, rarityId: id, conditionId: id,
    sealedKindId: id, graderId: id, grade: 9.5, certNumber: "123", variants: ["holo"], quantity: 2, reserved: 1,
    price: 10, salePrice: null, featured: false, conditionNotesNl: "", conditionNotesEn: "", descriptionNl: "",
    descriptionEn: "", categoryIds: [], badgeIds: [], images: [],
  };
  const ok = (change: Partial<ProductInput>) => productInput.safeParse({ ...input, ...change }).success;

  it("keeps only the details that fit the type", () => {
    expect(fitToForm(input, "single")).toMatchObject({ conditionId: id, grade: null, graderId: null, certNumber: "", sealedKindId: null, variants: ["holo"] });
    expect(fitToForm(input, "graded")).toMatchObject({ conditionId: null, grade: 9.5, certNumber: "123" });
    expect(fitToForm({ ...input, setId: null }, "sealed")).toMatchObject({ sealedKindId: id, cardNumber: "", rarityId: null, variants: [] });
    expect(fitToForm(input, "lot")).toMatchObject({ sealedKindId: null, conditionId: null });
  });
  it("says what is missing", () => {
    expect(fitToForm({ ...input, setId: null }, "single")).toBe("Choose a set.");
    expect(fitToForm({ ...input, grade: null }, "graded")).toBe("Enter the grade.");
  });
  it("refuses impossible stock, grades and prices", () => {
    expect(ok({})).toBe(true);
    expect([ok({ reserved: 3 }), ok({ quantity: -1, reserved: 0 }), ok({ quantity: 1.5 })]).toEqual([false, false, false]);
    expect([ok({ grade: 11 }), ok({ grade: 9.3 }), ok({ salePrice: 10 })]).toEqual([false, false, false]);
  });
});

it("reads prices the way people type them", () => {
  expect(parsePrice("")).toBeNull();
  expect(parsePrice("75")).toBe(75);
  expect(parsePrice("€ 59,95")).toBe(59.95);
  for (const wrong of ["abc", "-5", "1,234", "12.345"]) expect(parsePrice(wrong), wrong).toBeUndefined();
});
