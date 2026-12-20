import { describe, expect, it } from "vitest";
import { CONTENT, settingsInput } from "@/lib/admin-input";
import { richText, richTextInput } from "@/lib/rich-text";

const doc = (...content: object[]) => ({ type: "doc", content });
const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

describe("richText", () => {
  it("treats an empty editor as no text", () => {
    for (const empty of [null, undefined, {}, "text", doc(), doc({ type: "paragraph" }), doc(paragraph("  "))]) {
      expect(richText(empty)).toBeNull();
    }
    expect(richText(doc(paragraph("Hi")))).not.toBeNull();
    expect(richText(doc({ type: "image", attrs: { src: "x" } }))).not.toBeNull();
  });
  it("stores an empty text as null", () => {
    expect(richTextInput.parse(doc({ type: "paragraph" }))).toBeNull();
    expect(richTextInput.safeParse(doc(paragraph("x".repeat(200_001)))).success).toBe(false);
  });
});

describe("content rules", () => {
  const page = {
    title_nl: "Over ons", title_en: "", slug: "over-ons", body_nl: null, body_en: null, meta_title_nl: "", meta_title_en: "",
    meta_description_nl: "", meta_description_en: "", og_image_path: null,
  };
  it("keeps pages away from addresses the site uses", () => {
    expect(CONTENT.pages.safeParse(page).success).toBe(true);
    for (const slug of ["cards", "Over Ons", "a/b", "", "-x"]) expect(CONTENT.pages.safeParse({ ...page, slug }).success, slug).toBe(false);
  });
  it("refuses unsafe links and foreign image paths", () => {
    const item = { label_nl: "x", label_en: "" };
    expect(CONTENT.menu_items.safeParse({ ...item, link: { type: "url", url: "javascript:alert(1)" } }).success).toBe(false);
    expect(CONTENT.menu_items.safeParse({ ...item, link: { type: "url", url: "https://example.com" } }).success).toBe(true);
    expect(settingsInput.safeParse({ logo_path: "https://example.com/x.png" }).success).toBe(false);
  });
  it("only changes known settings", () => {
    expect(settingsInput.safeParse({ site_name: "BodhiTcg" }).success).toBe(true);
    expect(settingsInput.safeParse({ id: false }).success).toBe(false);
    expect(settingsInput.safeParse({ whatsapp_number: "1" }).success).toBe(false);
  });
});
