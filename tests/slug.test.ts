import { describe, expect, it } from "vitest";
import { productSlug, slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Flabébé 12/131", "flabebe-12-131"],
    ["Beşiktaş", "besiktas"],
    ["İstanbul Başakşehir", "istanbul-basaksehir"],
    ["Malmö FF", "malmo-ff"],
    ["Brøndby IF", "brondby-if"],
    ["  1. FC Köln!  ", "1-fc-koln"],
    ["日本", ""],
  ])("%s", (input, expected) => expect(slugify(input)).toBe(expected));
});

describe("uniqueSlug", () => {
  it("numbers duplicates and fills in for an empty name", () => {
    expect(uniqueSlug("ajax", [])).toBe("ajax");
    expect(uniqueSlug("ajax", ["ajax", "ajax-2"])).toBe("ajax-3");
    expect(uniqueSlug("", [])).toBe("item");
  });
});

it("builds a product slug without the missing parts", () => {
  expect(productSlug({ name: "Charizard ex", number: "199/165", set: "151", grade: "PSA 9.5" })).toBe("charizard-ex-199-165-151-psa-9-5");
  expect(productSlug({ name: "Booster box", number: null, set: null })).toBe("booster-box");
  expect(productSlug({ name: "リザードン", number: "004" })).toBe("004");
  expect(productSlug({ name: "x".repeat(200) })).toHaveLength(90);
});
