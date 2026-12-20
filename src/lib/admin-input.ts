import { z } from "zod";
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

export const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Check the form.";
