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
  "list_options", "categories", "jerseys", "jersey_categories", "jersey_badges", "jersey_images",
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
    const anyTable = visitor.from(table as "jersey_images");
    const key = table.startsWith("jersey_") && table !== "jersey_images" ? "jersey_id" : "id";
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
    const bucket = visitor.storage.from("jerseys");
    const path = `access-test/${crypto.randomUUID()}.png`;
    const upload = await bucket.upload(path, new Blob(["x"], { type: "image/png" }));
    if (!upload.error) await server.storage.from("jerseys").remove([path]);
    expect(upload.error).not.toBeNull();
    expect((await bucket.list("sample")).data ?? []).toEqual([]);
    expect((await bucket.remove(["access-test/none.png"])).data ?? []).toEqual([]);
  });
});

describe("the trash", () => {
  const tag = `access-test-${crypto.randomUUID()}`;
  let jerseyId = "";

  beforeAll(async () => {
    const club = await server
      .from("categories")
      .insert({ slug: tag, name_nl: tag, deleted_at: new Date().toISOString() })
      .select("id")
      .single();
    const jersey = await server
      .from("jerseys")
      .insert({ slug: tag, club_id: club.data!.id, deleted_at: new Date().toISOString() })
      .select("id")
      .single();
    jerseyId = jersey.data!.id;
    const image = await server
      .from("jersey_images")
      .insert({ jersey_id: jerseyId, storage_path: "none", width: 1, height: 1 });
    expect(image.error).toBeNull();
  });

  afterAll(async () => {
    await server.from("jerseys").delete().eq("slug", tag);
    await server.from("categories").delete().eq("slug", tag);
  });

  it("is hidden from visitors, including its images", async () => {
    expect((await visitor.from("jerseys").select("id").eq("slug", tag)).data).toEqual([]);
    expect((await visitor.from("categories").select("id").eq("slug", tag)).data).toEqual([]);
    expect((await visitor.from("jersey_images").select("id").eq("jersey_id", jerseyId)).data).toEqual([]);
    expect((await server.from("jersey_images").select("id").eq("jersey_id", jerseyId)).data).toHaveLength(1);
  });
});

describe("data rules", () => {
  it("refuses a sale price that is not lower than the price", async () => {
    const { data } = await server.from("categories").select("id").limit(1).single();
    const { error } = await server
      .from("jerseys")
      .insert({ slug: `access-test-${crypto.randomUUID()}`, club_id: data!.id, price_eur: 50, sale_price_eur: 50 });
    expect(error?.message).toContain("sale_price_below_price");
  });
});
