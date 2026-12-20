import { describe, expect, it } from "vitest";
import { jerseySlug, slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it.each([
    ["Ajax 1995/96 Home", "ajax-1995-96-home"],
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

it("builds a jersey slug without the missing parts", () => {
  expect(jerseySlug({ club: "PSV", season: "2023/24", type: "Home" })).toBe("psv-2023-24-home");
  expect(jerseySlug({ club: "PSV", season: null, type: "Home" })).toBe("psv-home");
});
