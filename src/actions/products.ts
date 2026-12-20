"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import { firstIssue, fitToForm, ids, type ProductInput, productInput } from "@/lib/admin-input";
import type { ProductForm } from "@/lib/catalog";
import { IMAGE_BUCKET, imageUrl } from "@/lib/images";
import { productSlug, uniqueSlug } from "@/lib/slug";
import type { adminDb } from "@/lib/supabase/admin";

type Db = ReturnType<typeof adminDb>;

const UPLOAD_TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export type UploadType = keyof typeof UPLOAD_TYPES;

/** Short-lived links that let the browser send photos straight to storage. */
export async function createUploads(
  types: UploadType[],
): Promise<ActionResult<{ uploads: { path: string; uploadUrl: string; url: string }[] }>> {
  return adminAction(
    async (db) => {
      const checked = z.array(z.enum(["image/webp", "image/jpeg", "image/png"])).min(1).max(10).parse(types);
      const uploads = await Promise.all(
        checked.map(async (type) => {
          const path = `uploads/${crypto.randomUUID()}.${UPLOAD_TYPES[type]}`;
          const { signedUrl } = must(await db.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path));
          return { path, uploadUrl: signedUrl, url: imageUrl(path) };
        }),
      );
      return { uploads };
    },
    { refresh: false },
  );
}

type SlugParts = { name: string; number: string | null; setId: string | null; graderId: string | null; grade: number | null };

async function newSlug(db: Db, product: SlugParts) {
  const none = { data: null, error: null };
  const [set, grader] = await Promise.all([
    product.setId
      ? db.from("categories").select("name_nl, name_en").eq("id", product.setId).is("deleted_at", null).maybeSingle()
      : none,
    product.graderId ? db.from("list_options").select("name_nl, name_en").eq("id", product.graderId).maybeSingle() : none,
  ]);
  if (product.setId && !set.data) throw new UserError("This set no longer exists. Choose another one.");

  const base = productSlug({
    name: product.name,
    number: product.number,
    set: set.data && (set.data.name_en || set.data.name_nl),
    grade: product.grade === null ? null : `${grader.data?.name_en || grader.data?.name_nl || ""} ${product.grade}`,
  });
  const taken = must(await db.from("products").select("slug").like("slug", `${base}%`));
  return uniqueSlug(base, taken.map((p) => p.slug));
}

export async function saveProduct(
  id: string | null,
  input: ProductInput,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const parsed = productInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const type = must(
      await db.from("list_options").select("form").eq("id", parsed.data.typeId).eq("list", "type").is("deleted_at", null),
    )[0];
    if (!type) throw new UserError("This type no longer exists. Choose another one.");
    const product = fitToForm(parsed.data, type.form as ProductForm);
    if (typeof product === "string") throw new UserError(product);

    const save = async () =>
      db.rpc("save_product", {
        // The generated type leaves out that this is null for a new product.
        p_id: (id && z.uuid().parse(id)) as string,
        p_product: {
          slug: id ? null : await newSlug(db, { ...product, number: product.cardNumber }),
          name: product.name,
          type_id: product.typeId,
          set_id: product.setId,
          card_number: product.cardNumber || null,
          language_id: product.languageId,
          rarity_id: product.rarityId,
          condition_id: product.conditionId,
          sealed_kind_id: product.sealedKindId,
          grader_id: product.graderId,
          grade: product.grade,
          cert_number: product.certNumber || null,
          is_holo: product.variants.includes("holo"),
          is_reverse_holo: product.variants.includes("reverse-holo"),
          is_first_edition: product.variants.includes("first-edition"),
          is_shadowless: product.variants.includes("shadowless"),
          quantity: product.quantity,
          reserved_quantity: product.reserved,
          price_eur: product.price,
          sale_price_eur: product.salePrice,
          featured: product.featured,
          condition_notes_nl: product.conditionNotesNl,
          condition_notes_en: product.conditionNotesEn,
          description_nl: product.descriptionNl,
          description_en: product.descriptionEn,
        },
        p_images: product.images.map((image) => ({
          storage_path: image.path,
          preview_path: image.previewPath,
          width: image.width,
          height: image.height,
        })),
        p_category_ids: product.categoryIds,
        p_badge_ids: product.badgeIds,
      });

    let saved = await save();
    // Two products saved at the same moment can pick the same link name. Pick a new one once.
    if (saved.error?.code === "23505" && !id) saved = await save();
    if (saved.error?.code === "23503") {
      throw new UserError("One of your choices was deleted in the meantime. Reload the page and choose again.");
    }
    if (saved.error?.code === "P0002") {
      throw new UserError("This product was deleted. You can restore it from the trash.");
    }
    return { id: must(saved) };
  });
}

const STOCK_CHANGES = {
  add: [1, 0],
  remove: [-1, 0],
  reserve: [0, 1],
  release: [0, -1],
  sellReserved: [-1, -1],
} as const;
export type StockChange = keyof typeof STOCK_CHANGES;

/** The quick stock buttons. The database does the sum, so two quick taps both count. */
export async function changeStock(
  productId: string,
  change: StockChange,
): Promise<ActionResult<{ quantity: number; reserved: number }>> {
  return adminAction(async (db) => {
    const [stock, reserved] = STOCK_CHANGES[z.enum(["add", "remove", "reserve", "release", "sellReserved"]).parse(change)];
    const row = must(
      await db.rpc("adjust_stock", { p_id: z.uuid().parse(productId), p_stock: stock, p_reserved: reserved }),
    )[0];
    if (!row) throw new UserError("This product was deleted. You can restore it from the trash.");
    return { quantity: row.quantity, reserved: row.reserved_quantity };
  });
}

/** For several products at once: everything sold, everything held, or nothing held. */
export async function setStatus(
  productIds: string[],
  status: "sold" | "reserved" | "released",
): Promise<ActionResult> {
  return adminAction(async (db) => {
    const selected = ids.parse(productIds);
    if (z.enum(["sold", "reserved", "released"]).parse(status) !== "reserved") {
      const values = status === "sold" ? { quantity: 0, reserved_quantity: 0 } : { reserved_quantity: 0 };
      must(await db.from("products").update(values).in("id", selected).is("deleted_at", null).select("id"));
      return {};
    }
    // The database limits the reserved number to what is in stock.
    const results = await Promise.all(
      selected.map((id) => db.rpc("adjust_stock", { p_id: id, p_stock: 0, p_reserved: 99_999 })),
    );
    results.forEach(must);
    return {};
  });
}

export async function trashProducts(productIds: string[]): Promise<ActionResult> {
  return adminAction(async (db) => {
    must(
      await db
        .from("products")
        .update({ deleted_at: new Date().toISOString() })
        .in("id", ids.parse(productIds))
        .select("id"),
    );
    return {};
  });
}

/** The copy starts with one in stock, without a certificate number, and shares the photos. */
export async function duplicateProduct(productId: string): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const source = must(
      await db
        .from("products")
        .select("*, images:product_images(*), links:product_categories(category_id), badges:product_badges(badge_id)")
        .eq("id", z.uuid().parse(productId))
        .is("deleted_at", null)
        .single(),
    );
    const { images, links, badges, ...product } = source;
    const slug = await newSlug(db, {
      name: product.name, number: product.card_number, setId: product.set_id, graderId: product.grader_id, grade: product.grade,
    });
    const id = must(
      await db.rpc("save_product", {
        p_id: null as unknown as string,
        p_product: { ...product, slug, quantity: 1, reserved_quantity: 0, cert_number: null },
        p_images: images
          .toSorted((a, b) => a.position - b.position)
          .map(({ storage_path, preview_path, width, height }) => ({ storage_path, preview_path, width, height })),
        p_category_ids: links.map((l) => l.category_id),
        p_badge_ids: badges.map((b) => b.badge_id),
      }),
    );
    return { id };
  });
}
