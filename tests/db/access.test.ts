// Runs against the real database from .env.local: pnpm test:db
// Checks the access rules with the same key a visitor could obtain.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/types";

const options = { auth: { persistSession: false } };
const url = process.env.SUPABASE_URL!;
const visitor = createClient<Database>(url, process.env.SUPABASE_PUBLISHABLE_KEY!, options);
const server = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, options);

const PERMISSION_DENIED = "42501";
const readable = [
  "list_options", "categories", "products", "product_categories", "product_badges", "product_images",
  "pages", "hero_slides", "home_sections", "menu_items", "footer_columns", "footer_links", "site_settings",
] as const;
const everyTable = [...readable, "login_attempts"] as const;

describe("visitors", () => {
  it.each(readable)("can read %s", async (table) => {
    const { error } = await visitor.from(table).select("*").limit(1);
    expect(error).toBeNull();
  });

  it("cannot read login attempts", async () => {
    const { error } = await visitor.from("login_attempts").select("*");
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  // The filters match no rows, so nothing changes even if a rule were missing.
  it.each(everyTable)("cannot write to %s", async (table) => {
    const anyTable = visitor.from(table as "product_images");
    const key = table.startsWith("product_") && table !== "product_images" ? "product_id" : "id";
    const none =
      table === "site_settings" ? "false" : table === "login_attempts" ? "-1" : crypto.randomUUID();
    // login_attempts.id can never be set, which would hide the permission error.
    const change = table === "login_attempts" ? { ip_hash: "x" } : { [key]: none };
    const results = await Promise.all([
      anyTable.insert({} as never),
      anyTable.update(change as never).eq(key as "id", none),
      anyTable.delete().eq(key as "id", none),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(Array(3).fill(PERMISSION_DENIED));
  });

  it("cannot upload, list or delete files", async () => {
    const bucket = visitor.storage.from("products");
    const path = `access-test/${crypto.randomUUID()}.png`;
    const upload = await bucket.upload(path, new Blob(["x"], { type: "image/png" }));
    if (!upload.error) await server.storage.from("products").remove([path]);
    expect(upload.error).not.toBeNull();
    expect((await bucket.list("sample")).data ?? []).toEqual([]);
    expect((await bucket.remove(["access-test/none.png"])).data ?? []).toEqual([]);
  });
});

describe("the trash", () => {
  const tag = `access-test-${crypto.randomUUID()}`;
  let productId = "";

  beforeAll(async () => {
    const set = await server
      .from("categories")
      .insert({ slug: tag, name_nl: tag, deleted_at: new Date().toISOString() })
      .select("id")
      .single();
    const type = await server.from("list_options").select("id").eq("list", "type").limit(1).single();
    const product = await server
      .from("products")
      .insert({ slug: tag, name: tag, type_id: type.data!.id, set_id: set.data!.id, deleted_at: new Date().toISOString() })
      .select("id")
      .single();
    productId = product.data!.id;
    const image = await server
      .from("product_images")
      .insert({ product_id: productId, storage_path: "none", width: 1, height: 1 });
    expect(image.error).toBeNull();
  });

  afterAll(async () => {
    await server.from("products").delete().eq("slug", tag);
    await server.from("categories").delete().eq("slug", tag);
  });

  it("is hidden from visitors, including its images", async () => {
    expect((await visitor.from("products").select("id").eq("slug", tag)).data).toEqual([]);
    expect((await visitor.from("categories").select("id").eq("slug", tag)).data).toEqual([]);
    expect((await visitor.from("product_images").select("id").eq("product_id", productId)).data).toEqual([]);
    expect((await server.from("product_images").select("id").eq("product_id", productId)).data).toHaveLength(1);
  });
});

describe("data rules", () => {
  const add = async (values: Partial<Database["public"]["Tables"]["products"]["Insert"]>) => {
    const { data } = await server.from("list_options").select("id").eq("list", "type").limit(1).single();
    const { error } = await server
      .from("products")
      .insert({ slug: `access-test-${crypto.randomUUID()}`, name: "test", type_id: data!.id, ...values });
    return error?.message;
  };
  it("refuses a sale price that is not lower than the price", async () => {
    expect(await add({ price_eur: 50, sale_price_eur: 50 })).toContain("sale_price_below_price");
  });
  it("refuses to reserve more than there is", async () => {
    expect(await add({ quantity: 1, reserved_quantity: 2 })).toContain("reserved_within_stock");
  });
});
