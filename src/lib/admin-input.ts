import { z } from "zod";
import { linkSchema } from "./links";
import { richTextInput } from "./rich-text";
import { DISPLAY_FONTS, type DisplayFont } from "./theme";
import { CATEGORY_RULES, FORM_FIELDS, FORMS, type ProductForm, VARIANTS } from "./catalog";

/** Shapes of everything the admin forms send. The server actions check them again. */

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);
const id = z.uuid();
export const ids = z.array(id).min(1).max(500);

/** Only files this site uploaded itself. */
export const imagePath = z.string().regex(/^(uploads|sample)\/[a-z0-9/-]+\.(webp|jpg|png)$/);

const price = z.number().min(0).max(999_999).nullable();

const stock = z.int("Enter a whole number.").min(0).max(99_999, "That is too many.");

export const productInput = z
  .object({
    name: text(120).min(1, "Enter a name."),
    typeId: z.uuid("Choose a type."),
    setId: id.nullable(),
    cardNumber: text(20),
    languageId: id.nullable(),
    rarityId: id.nullable(),
    conditionId: id.nullable(),
    sealedKindId: id.nullable(),
    graderId: id.nullable(),
    grade: z.number().min(1, "A grade is between 1 and 10.").max(10, "A grade is between 1 and 10.").multipleOf(0.5, "Use whole or half grades, such as 9.5.").nullable(),
    certNumber: text(30),
    variants: z.array(z.enum(VARIANTS)),
    quantity: stock,
    reserved: stock,
    price,
    salePrice: price,
    featured: z.boolean(),
    conditionNotesNl: text(1000),
    conditionNotesEn: text(1000),
    descriptionNl: text(5000),
    descriptionEn: text(5000),
    categoryIds: z.array(id).max(50),
    badgeIds: z.array(id).max(20),
    images: z
      .array(
        z.object({
          path: imagePath,
          previewPath: imagePath.nullable(),
          width: z.int().min(1).max(10_000),
          height: z.int().min(1).max(10_000),
        }),
      )
      .max(20, "Use at most 20 photos."),
  })
  .refine((p) => p.reserved <= p.quantity, {
    message: "You cannot reserve more than you have in stock.",
    path: ["reserved"],
  })
  .refine((p) => p.salePrice === null || (p.price !== null && p.salePrice < p.price), {
    message: "The sale price must be lower than the normal price.",
    path: ["salePrice"],
  });
export type ProductInput = z.infer<typeof productInput>;

/**
 * Keeps only the details that belong to this kind of product, so a card that was changed into
 * a booster box does not keep its old condition. Returns a message when something is missing.
 */
export function fitToForm(product: ProductInput, form: ProductForm): ProductInput | string {
  const fields = FORM_FIELDS[form];
  if (fields.setRequired && !product.setId) return "Choose a set.";
  if (fields.grading && !product.graderId) return "Choose the grading company.";
  if (fields.grading && product.grade === null) return "Enter the grade.";
  return {
    ...product,
    cardNumber: fields.card ? product.cardNumber : "",
    rarityId: fields.card ? product.rarityId : null,
    variants: fields.card ? product.variants : [],
    conditionId: fields.condition ? product.conditionId : null,
    sealedKindId: fields.sealedKind ? product.sealedKindId : null,
    graderId: fields.grading ? product.graderId : null,
    grade: fields.grading ? product.grade : null,
    certNumber: fields.grading ? product.certNumber : "",
  };
}

export const categoryInput = z
  .object({
    nameNl: text(80).min(1, "Enter a name."),
    nameEn: text(80),
    parentId: id.nullable(),
    imagePath: imagePath.nullable(),
    rule: z.enum(CATEGORY_RULES).nullable(),
    ruleOptionId: id.nullable(),
    showInMenu: z.boolean(),
    showOnHome: z.boolean(),
  })
  .refine((c) => (c.rule !== "type" && c.rule !== "language") || c.ruleOptionId, {
    message: "Choose what fills this category.",
    path: ["ruleOptionId"],
  });
export type CategoryInput = z.infer<typeof categoryInput>;

export const optionInput = z
  .object({
    list: z.enum(["type", "sealed_kind", "language", "rarity", "condition", "grader", "badge"]),
    nameNl: text(60).min(1, "Enter a name."),
    nameEn: text(60),
    color: z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),
    form: z.enum(FORMS).nullable(),
  })
  .refine((o) => o.list !== "type" || o.form, { message: "Choose what kind of product this is.", path: ["form"] });
export type OptionInput = z.infer<typeof optionInput>;

/** "06 12 34 56 78", "+31 6 12345678" and "0031612345678" all become "31612345678". */
export function normalizePhone(value: string): string {
  const compact = value.replace(/[\s().-]/g, "");
  return compact.replace(/^\+/, "").replace(/^00/, "").replace(/^0(?=[1-9])/, "31");
}

/** Accepts a name, an @name or a full profile link. */
export function normalizeInstagram(value: string): string {
  return value
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?].*$/, "");
}

export const contactInput = z.object({
  whatsapp: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^([1-9][0-9]{7,14})?$/, "Enter a full phone number, such as 06 12345678.")),
  instagram: z
    .string()
    .transform(normalizeInstagram)
    .pipe(z.string().regex(/^[A-Za-z0-9._]{0,30}$/, "Enter your Instagram name, such as bodhitcg.")),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  messageNl: text(500).min(1, "Enter a message in Dutch."),
  messageEn: text(500),
});
export type ContactInput = z.input<typeof contactInput>;

// Content that is the same in the database and in the form, so the names match the columns.

const button = { button_nl: text(40), button_en: text(40), link: linkSchema };

export const SECTION_TYPES = ["hero", "new_in", "category_tiles", "featured", "about", "contact", "text_image"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Addresses the site already uses itself. */
const TAKEN_SLUGS = ["home", "cards", "jerseys", "share"];

export const CONTENT = {
  hero_slides: z.object({
    image_path: imagePath.nullable(),
    title_nl: text(80),
    title_en: text(80),
    subtitle_nl: text(160),
    subtitle_en: text(160),
    ...button,
  }),
  home_sections: z.object({
    type: z.enum(SECTION_TYPES),
    title_nl: text(80),
    title_en: text(80),
    body_nl: richTextInput,
    body_en: richTextInput,
    image_path: imagePath.nullable(),
    ...button,
  }),
  menu_items: z.object({ label_nl: text(40).min(1, "Enter a name."), label_en: text(40), link: linkSchema }),
  footer_columns: z.object({ title_nl: text(40).min(1, "Enter a title."), title_en: text(40) }),
  footer_links: z.object({
    column_id: id,
    label_nl: text(60).min(1, "Enter a name."),
    label_en: text(60),
    link: linkSchema,
  }),
  pages: z.object({
    title_nl: text(80).min(1, "Enter a title."),
    title_en: text(80),
    slug: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "The address can have small letters, numbers and dashes, such as about-us.")
      .max(60, "Use at most 60 characters.")
      .refine((slug) => !TAKEN_SLUGS.includes(slug), "The site already uses this address. Choose another one."),
    body_nl: richTextInput,
    body_en: richTextInput,
    meta_title_nl: text(70),
    meta_title_en: text(70),
    meta_description_nl: text(200),
    meta_description_en: text(200),
    og_image_path: imagePath.nullable(),
  }),
};
export type ContentTable = keyof typeof CONTENT;
export type ContentInput<T extends ContentTable> = z.input<(typeof CONTENT)[T]>;

/** Each settings screen sends only its own part. */
export const settingsInput = z
  .strictObject({
    site_name: text(40).min(1, "Enter a name."),
    logo_path: imagePath.nullable(),
    favicon_path: imagePath.nullable(),
    default_og_image_path: imagePath.nullable(),
    accent_color: z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a color."),
    display_font: z.enum(Object.keys(DISPLAY_FONTS) as [DisplayFont, ...DisplayFont[]]),
    new_in_days: z.int("Enter a whole number of days.").min(1, "Use at least 1 day.").max(365, "Use at most 365 days."),
    announcement_active: z.boolean(),
    announcement_nl: text(160),
    announcement_en: text(160),
    social_links: z
      .array(
        z.object({
          name: text(30).min(1, "Give every link a name."),
          url: z.url({ protocol: /^https?$/, error: "Enter a full web address, such as https://example.com." }),
        }),
      )
      .max(10, "Use at most 10 links."),
    footer_contact_nl: text(500),
    footer_contact_en: text(500),
    copyright_nl: text(160),
    copyright_en: text(160),
    disclaimer_nl: text(400),
    disclaimer_en: text(400),
    show_admin_link: z.boolean(),
  })
  .partial();
export type SettingsInput = z.input<typeof settingsInput>;

export const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Check the form.";
