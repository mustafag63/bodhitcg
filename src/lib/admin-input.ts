import { z } from "zod";
import { STATUSES } from "./catalog";

/** Shapes of everything the admin forms send. The server actions check them again. */

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);
const id = z.uuid();
export const ids = z.array(id).min(1).max(500);

/** Only files this site uploaded itself. */
export const imagePath = z.string().regex(/^(uploads|sample)\/[a-z0-9/-]+\.(webp|jpg|png)$/);

const price = z.number().min(0).max(999_999).nullable();

export const jerseyInput = z
  .object({
    clubId: z.uuid("Choose a club."),
    typeId: id.nullable(),
    seasonId: id.nullable(),
    conditionId: id.nullable(),
    sizeId: id.nullable(),
    isRetro: z.boolean(),
    price,
    salePrice: price,
    status: z.enum(STATUSES),
    featured: z.boolean(),
    playerName: text(60),
    playerNumber: text(5),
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
  .refine((j) => j.salePrice === null || (j.price !== null && j.salePrice < j.price), {
    message: "The sale price must be lower than the normal price.",
    path: ["salePrice"],
  });
export type JerseyInput = z.infer<typeof jerseyInput>;

export const categoryInput = z
  .object({
    nameNl: text(80).min(1, "Enter a name."),
    nameEn: text(80),
    parentId: id.nullable(),
    imagePath: imagePath.nullable(),
    rule: z.enum(["new_in", "retro", "sale", "condition"]).nullable(),
    ruleOptionId: id.nullable(),
    showInMenu: z.boolean(),
    showOnHome: z.boolean(),
  })
  .refine((c) => c.rule !== "condition" || c.ruleOptionId, {
    message: "Choose which condition fills this category.",
    path: ["ruleOptionId"],
  });
export type CategoryInput = z.infer<typeof categoryInput>;

export const optionInput = z.object({
  list: z.enum(["type", "condition", "size", "season", "badge"]),
  nameNl: text(60).min(1, "Enter a name."),
  nameEn: text(60),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),
});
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
