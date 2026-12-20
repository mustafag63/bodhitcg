import { describe, expect, it } from "vitest";
import {
  type Category, discountPercent, filterJerseys, isNewIn, type Jersey, jerseyName, matchesCategory,
  type Option, parseFilters,
} from "@/lib/catalog";
import { parsePrice } from "@/lib/format";

const option = (slug: string, nl = slug, en = ""): Option => ({ id: `o-${slug}`, slug, nl, en, color: null });
const category = (slug: string, extra: Partial<Category> = {}): Category => ({
  id: `c-${slug}`, slug, nl: slug, en: "", parentId: null, rule: null, ruleOptionId: null,
  imagePath: null, showInMenu: true, showOnHome: false, position: 0, ...extra,
});

const eredivisie = category("eredivisie");
const ajax = category("ajax", { nl: "Ajax", parentId: eredivisie.id });
const besiktas = category("besiktas", { nl: "Beşiktaş", parentId: "c-super-lig" });
const now = Date.parse("2026-12-20T12:00:00Z");

const jersey = (slug: string, extra: Partial<Jersey> = {}): Jersey => ({
  id: slug, slug, club: ajax, season: option("1995-96", "1995/96"), type: option("home", "Thuis", "Home"),
  condition: option("good"), size: option("l", "L"), isRetro: false, price: 50, salePrice: null,
  status: "available", featured: false, playerName: null, playerNumber: null,
  createdAt: "2026-12-01T12:00:00Z", images: [], categoryIds: [], badges: [], ...extra,
});

const run = (list: Jersey[], query: string) =>
  filterJerseys(list, parseFilters(new URLSearchParams(query)), { categories: [eredivisie, ajax, besiktas], newInDays: 14, now })
    .map((j) => j.slug);

it("names a jersey in both languages, with Dutch as the stand-in", () => {
  expect(jerseyName(jersey("a"), "nl")).toBe("Ajax 1995/96 Thuis");
  expect(jerseyName(jersey("a"), "en")).toBe("Ajax 1995/96 Home");
  expect(jerseyName(jersey("a", { season: null, type: null }), "en")).toBe("Ajax");
});

it("rounds a discount down, so it never promises too much", () => {
  expect(discountPercent(jersey("a", { price: 75, salePrice: 59 }))).toBe(21);
  expect(discountPercent(jersey("a"))).toBeNull();
  expect(discountPercent(jersey("a", { price: 100, salePrice: 99.9 }))).toBeNull();
});

it("marks jerseys as new for the chosen number of days", () => {
  const added = (createdAt: string) => isNewIn(jersey("a", { createdAt }), 14, now);
  expect(added("2026-12-07T12:00:00Z")).toBe(true);
  expect(added("2026-12-05T12:00:00Z")).toBe(false);
});

describe("matchesCategory", () => {
  const context = { newInDays: 14, now };
  it("covers the club, its league, extra categories and automatic ones", () => {
    const j = jersey("a", { isRetro: true, salePrice: 40, categoryIds: ["c-gifts"] });
    expect(matchesCategory(j, ajax, context)).toBe(true);
    expect(matchesCategory(j, eredivisie, context)).toBe(true);
    expect(matchesCategory(j, category("gifts"), context)).toBe(true);
    expect(matchesCategory(j, category("other"), context)).toBe(false);
    expect(matchesCategory(j, category("retro", { rule: "retro" }), context)).toBe(true);
    expect(matchesCategory(j, category("sale", { rule: "sale" }), context)).toBe(true);
    expect(matchesCategory(j, category("good", { rule: "condition", ruleOptionId: "o-good" }), context)).toBe(true);
    expect(matchesCategory(j, category("new", { rule: "new_in" }), context)).toBe(false);
  });
});

describe("filterJerseys", () => {
  const list = [
    jersey("old", { createdAt: "2026-01-01T00:00:00Z", price: 20 }),
    jersey("sold", { status: "sold", createdAt: "2026-12-19T00:00:00Z", price: 10 }),
    jersey("sale", { price: 90, salePrice: 60, size: option("m", "M"), createdAt: "2026-06-01T00:00:00Z" }),
    jersey("ask", { club: besiktas, price: null, playerName: "Quaresma", playerNumber: "7", createdAt: "2026-07-01T00:00:00Z" }),
  ];

  it("shows newest first, with sold jerseys at the end", () => {
    expect(run(list, "")).toEqual(["ask", "sale", "old", "sold"]);
  });
  it("sorts by the price people pay, with price on request after the priced ones", () => {
    expect(run(list, "sort=price-asc")).toEqual(["old", "sale", "ask", "sold"]);
    expect(run(list, "sort=price-desc")).toEqual(["sale", "old", "ask", "sold"]);
  });
  it("combines filters, and treats choices within one filter as either-or", () => {
    expect(run(list, "size=m&size=l&club=ajax")).toEqual(["sale", "old", "sold"]);
    expect(run(list, "size=m&status=sold")).toEqual([]);
    expect(run(list, "category=eredivisie&status=available")).toEqual(["sale", "old"]);
  });
  it("uses the sale price for a price range and leaves out price on request", () => {
    expect(run(list, "min=50&max=70")).toEqual(["sale"]);
  });
  it("searches without accents, in any word order, including players", () => {
    expect(run(list, "q=besiktas")).toEqual(["ask"]);
    expect(run(list, "q=7+quaresma")).toEqual(["ask"]);
    expect(run(list, "q=home+AJAX+1995/96")).toEqual(["sale", "old", "sold"]);
  });
  it("shows nothing for an unknown category and ignores broken values", () => {
    expect(run(list, "category=nope")).toEqual([]);
    expect(run(list, "min=abc&sort=drop&status=x")).toHaveLength(4);
  });
});

it("reads prices the way people type them", () => {
  expect(parsePrice("")).toBeNull();
  expect(parsePrice("75")).toBe(75);
  expect(parsePrice("€ 59,95")).toBe(59.95);
  for (const wrong of ["abc", "-5", "1,234", "12.345"]) expect(parsePrice(wrong), wrong).toBeUndefined();
});
