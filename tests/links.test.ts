import { describe, expect, it } from "vitest";
import { fillTemplate, instagramUrl, whatsappUrl } from "@/lib/contact";
import { resolveLink } from "@/lib/links";

const context = {
  categories: [
    { id: "11111111-1111-4111-8111-111111111111", slug: "graded", parentId: null },
    { id: "22222222-2222-4222-8222-222222222222", slug: "151", parentId: "x" },
  ],
  pages: [
    { id: "33333333-3333-4333-8333-333333333333", slug: "home", systemKey: "home" },
    { id: "44444444-4444-4444-8444-444444444444", slug: "cards", systemKey: "cards" },
    { id: "55555555-5555-4555-8555-555555555555", slug: "faq", systemKey: null },
  ],
};
const resolve = (link: unknown) => resolveLink(link, context);

describe("resolveLink", () => {
  it("resolves every kind of link", () => {
    expect(resolve({ type: "category", id: context.categories[0].id })).toEqual({ href: "/cards?category=graded", external: false });
    expect(resolve({ type: "category", id: context.categories[1].id })).toEqual({ href: "/cards?set=151", external: false });
    expect(resolve({ type: "page", id: context.pages[0].id })).toEqual({ href: "/", external: false });
    expect(resolve({ type: "page", id: context.pages[1].id })).toEqual({ href: "/cards", external: false });
    expect(resolve({ type: "page", id: context.pages[2].id })).toEqual({ href: "/faq", external: false });
    expect(resolve({ type: "filter", query: "language=jp&variant=holo" })).toEqual({ href: "/cards?language=jp&variant=holo", external: false });
    expect(resolve({ type: "url", url: "https://instagram.com/x" })).toEqual({ href: "https://instagram.com/x", external: true });
  });

  it("hides links to things that are gone, and anything unsafe or broken", () => {
    const missing = "99999999-9999-4999-8999-999999999999";
    for (const link of [
      { type: "none" }, { type: "sets" }, { type: "category", id: missing }, { type: "page", id: missing },
      { type: "url", url: "javascript:alert(1)" }, { type: "url", url: "data:text/html,x" }, { type: "url", url: "nope" },
      { type: "what" }, null, "text",
    ]) expect(resolve(link), JSON.stringify(link)).toBeNull();
  });
});

describe("contact links", () => {
  it("fills in the template, also when a name looks like a placeholder", () => {
    expect(fillTemplate("Hi {product}\n{url} {url}", { product: "{url} $& FC", url: "https://x.nl/a" })).toBe(
      "Hi {url} $& FC\nhttps://x.nl/a https://x.nl/a",
    );
  });
  it("encodes the message and hides a button without details", () => {
    expect(whatsappUrl("31612345678", "Hoi & hallo\n#1")).toBe("https://wa.me/31612345678?text=Hoi%20%26%20hallo%0A%231");
    expect(whatsappUrl("", "x")).toBeNull();
    expect(instagramUrl("bodhitcg")).toBe("https://ig.me/m/bodhitcg");
    expect(instagramUrl("")).toBeNull();
  });
});
