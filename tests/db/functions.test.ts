// Runs against the real database from .env.local: pnpm test:db
// Creates its own rows, marked with a random tag, and removes them afterwards.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database, Json } from "@/lib/supabase/types";

const options = { auth: { persistSession: false } };
const server = createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, options);
const visitor = createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, options);

const tag = `function-test-${crypto.randomUUID()}`;
let club = "";
let size = "";
let type = "";

const image = (name: string) => ({ storage_path: name, preview_path: null, width: 4, height: 5 });
const save = (id: string | null, jersey: Record<string, Json>, images: Json = [], badges: string[] = []) =>
  server.rpc("save_jersey", {
    // The generated type leaves out that this may be null for a new jersey.
    p_id: id as string,
    p_jersey: {
      slug: tag, club_id: club, is_retro: false, status: "available", featured: false,
      condition_notes_nl: "", condition_notes_en: "", description_nl: "", description_en: "", ...jersey,
    },
    p_images: images,
    p_category_ids: [],
    p_badge_ids: badges,
  });

beforeAll(async () => {
  // Hidden from visitors: the test category starts in the trash.
  const created = await server
    .from("categories")
    .insert({ slug: tag, name_nl: tag, deleted_at: new Date().toISOString() })
    .select("id")
    .single();
  club = created.data!.id;
  const lists = await server.from("list_options").select("id, list").in("list", ["size", "type"]);
  size = lists.data!.find((o) => o.list === "size")!.id;
  type = lists.data!.find((o) => o.list === "type")!.id;
});

afterAll(async () => {
  await server.from("jerseys").delete().eq("club_id", club);
  await server.from("categories").delete().eq("id", club);
});

describe("save_jersey", () => {
  it("creates, updates without changing the slug, and keeps photo order", async () => {
    const created = await save(null, { price_eur: 50 }, [image("a"), image("b")]);
    expect(created.error).toBeNull();
    const id = created.data!;

    const updated = await save(id, { slug: "something-else", price_eur: 60, size_id: size }, [image("b"), image("a")]);
    expect(updated.error).toBeNull();
    const { data } = await server
      .from("jerseys")
      .select("slug, price_eur, size_id, images:jersey_images(storage_path, position)")
      .eq("id", id)
      .single();
    expect(data).toMatchObject({ slug: tag, price_eur: 60, size_id: size });
    expect(data!.images.toSorted((a, b) => a.position - b.position).map((i) => i.storage_path)).toEqual(["b", "a"]);
  });

  it("changes nothing when one part is refused", async () => {
    const { data: before } = await server.from("jerseys").select("id, price_eur").eq("slug", tag).single();
    const failed = await save(before!.id, { price_eur: 999 }, [image("c")], [crypto.randomUUID()]);
    expect(failed.error).not.toBeNull();
    const { data: after } = await server
      .from("jerseys").select("price_eur, images:jersey_images(storage_path)").eq("slug", tag).single();
    expect(after!.price_eur).toBe(before!.price_eur);
    expect(after!.images).toHaveLength(2);
  });

  it("refuses an option from the wrong list", async () => {
    const { error } = await save(null, { slug: `${tag}-2`, size_id: type });
    expect(error?.message).toContain("no longer exists");
  });
});

describe("access", () => {
  it("keeps visitors out of every function", async () => {
    const results = await Promise.all([
      visitor.rpc("save_order", { p_table: "categories", p_ids: [] }),
      visitor.rpc("purge_trash", { p_days: 36500 }),
      visitor.rpc("unused_files"),
      visitor.rpc("save_jersey", { p_id: tag, p_jersey: {}, p_images: [], p_category_ids: [], p_badge_ids: [] }),
    ]);
    expect(results.map((r) => r.error?.code)).toEqual(Array(4).fill("42501"));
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
    expect(data).not.toContain("sample/slides/new.webp");
  });
});
