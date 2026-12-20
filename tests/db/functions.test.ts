// Runs against the real database from .env.local: pnpm test:db
// Creates its own rows, marked with a random tag, and removes them afterwards.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database, Json } from "@/lib/supabase/types";

const options = { auth: { persistSession: false } };
const server = createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, options);
const visitor = createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, options);

const tag = `function-test-${crypto.randomUUID()}`;
let set = "";
let type = "";
let rarity = "";

const image = (name: string) => ({ storage_path: name, preview_path: null, width: 4, height: 5 });
const save = (id: string | null, product: Record<string, Json>, images: Json = [], badges: string[] = []) =>
  server.rpc("save_product", {
    // The generated type leaves out that this may be null for a new product.
    p_id: id as string,
    p_product: {
      slug: tag, name: "Test card", type_id: type, set_id: set, is_holo: true, is_reverse_holo: false,
      is_first_edition: false, is_shadowless: false, quantity: 2, reserved_quantity: 0, featured: false,
      condition_notes_nl: "", condition_notes_en: "", description_nl: "", description_en: "", ...product,
    },
    p_images: images,
    p_category_ids: [],
    p_badge_ids: badges,
  });

beforeAll(async () => {
  const created = await server
    .from("categories")
    .insert({ slug: tag, name_nl: tag, deleted_at: new Date().toISOString() })
    .select("id")
    .single();
  set = created.data!.id;
  const lists = await server.from("list_options").select("id, list").in("list", ["rarity", "type"]);
  rarity = lists.data!.find((o) => o.list === "rarity")!.id;
  type = lists.data!.find((o) => o.list === "type")!.id;
});

afterAll(async () => {
  await server.from("products").delete().eq("set_id", set);
  await server.from("categories").delete().eq("id", set);
});

describe("save_product", () => {
  it("creates, updates without changing the slug, and keeps photo order", async () => {
    const created = await save(null, { price_eur: 50 }, [image("a"), image("b")]);
    expect(created.error).toBeNull();
    const id = created.data!;

    const updated = await save(id, { slug: "something-else", price_eur: 60, rarity_id: rarity }, [image("b"), image("a")]);
    expect(updated.error).toBeNull();
    const { data } = await server
      .from("products")
      .select("slug, price_eur, rarity_id, is_holo, images:product_images(storage_path, position)")
      .eq("id", id)
      .single();
    expect(data).toMatchObject({ slug: tag, price_eur: 60, rarity_id: rarity, is_holo: true });
    expect(data!.images.toSorted((a, b) => a.position - b.position).map((i) => i.storage_path)).toEqual(["b", "a"]);
  });

  it("changes nothing when one part is refused", async () => {
    const { data: before } = await server.from("products").select("id, price_eur").eq("slug", tag).single();
    const failed = await save(before!.id, { price_eur: 999 }, [image("c")], [crypto.randomUUID()]);
    expect(failed.error).not.toBeNull();
    const { data: after } = await server
      .from("products").select("price_eur, images:product_images(storage_path)").eq("slug", tag).single();
    expect(after!.price_eur).toBe(before!.price_eur);
    expect(after!.images).toHaveLength(2);
  });

  it("refuses an option from the wrong list", async () => {
    const { error } = await save(null, { slug: `${tag}-2`, rarity_id: type });
    expect(error?.message).toContain("no longer exists");
  });
});

describe("adjust_stock", () => {
  const read = async () =>
    (await server.from("products").select("id, quantity, reserved_quantity, status").eq("slug", tag).single()).data!;
  const adjust = async (stock: number, reserved: number) => {
    const { error } = await server.rpc("adjust_stock", { p_id: (await read()).id, p_stock: stock, p_reserved: reserved });
    expect(error).toBeNull();
    const { quantity, reserved_quantity, status } = await read();
    return [quantity, reserved_quantity, status];
  };

  it("keeps reserved apart from sold, and the status in step", async () => {
    expect(await adjust(0, 1)).toEqual([2, 1, "available"]);
    expect(await adjust(0, 1)).toEqual([2, 2, "reserved"]);
    expect(await adjust(-1, -1)).toEqual([1, 1, "reserved"]);
    expect(await adjust(-1, 0)).toEqual([0, 0, "sold"]);
    expect(await adjust(-1, -1)).toEqual([0, 0, "sold"]);
    expect(await adjust(0, 1)).toEqual([0, 0, "sold"]);
    expect(await adjust(1, 0)).toEqual([1, 0, "available"]);
  });

  it("counts every tap when several arrive at once", async () => {
    const { id } = await read();
    await Promise.all(Array.from({ length: 10 }, () => server.rpc("adjust_stock", { p_id: id, p_stock: 1, p_reserved: 0 })));
    expect((await read()).quantity).toBe(11);
  });
});

describe("search_suggestions", () => {
  type Found = { products: { name: string }[]; categories: unknown[] };
  const find = async (query: string) => {
    const { data, error } = await visitor.rpc("search_suggestions", { p_query: query });
    expect(error).toBeNull();
    return data as Found;
  };
  const names = async (query: string) => (await find(query)).products.map((p) => p.name);

  it("finds by name, number and set, without accents or capitals, and follows changes", async () => {
    const name = "Zzqflabébé Ex";
    // The tag has random numbers, which a search for a number could hit by chance.
    await server.from("categories").update({ name_nl: "Wwqtéstset" }).eq("id", set);
    const { data: id } = await save(null, { slug: `${tag}-search`, name, card_number: "004/987" });
    for (const query of ["zzqfla", "ZZQFLABEBE", "qflabébé", "ex zzqfl", "zzqfl 4/987", "zzqfl 004/98", "zzqfl 4", "zzqfl testset"]) {
      expect(await names(query), query).toEqual([name]);
    }
    for (const query of ["zzqfl 987x", "zzqfl 87", "zzqfl 5/987", "%zzqfl_", "z"]) {
      expect(await names(query), query).toEqual(query === "%zzqfl_" ? [name] : []);
    }

    await server.from("categories").update({ name_en: "Wwqrenamed" }).eq("id", set);
    expect(await names("wwqren zzqfl")).toEqual([name]);
    await server.from("products").update({ deleted_at: new Date().toISOString() }).eq("id", id!);
    expect(await names("zzqfl")).toEqual([]);
  });
});

describe("access", () => {
  it("keeps visitors out of every function", async () => {
    const results = await Promise.all([
      visitor.rpc("save_order", { p_table: "categories", p_ids: [] }),
      visitor.rpc("purge_trash", { p_days: 36500 }),
      visitor.rpc("unused_files"),
      visitor.rpc("save_product", { p_id: tag, p_product: {}, p_images: [], p_category_ids: [], p_badge_ids: [] }),
      visitor.rpc("adjust_stock", { p_id: crypto.randomUUID(), p_stock: -1, p_reserved: 0 }),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(Array(5).fill("42501"));
  });

  it("only reorders tables on the list", async () => {
    const { error } = await server.rpc("save_order", { p_table: "site_settings", p_ids: [] });
    expect(error?.message).toContain("cannot be reordered");
  });
});

describe("cleanup", () => {
  it("lists unused files without failing", async () => {
    const { data, error } = await server.rpc("unused_files");
    expect(error).toBeNull();
    expect(data).not.toContain("sample/slides/cards.webp");
  });
});
