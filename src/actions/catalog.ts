"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import {
  type CategoryInput, categoryInput, firstIssue, ids, type OptionInput, optionInput,
} from "@/lib/admin-input";
import { slugify, uniqueSlug } from "@/lib/slug";

const products = (count: number) => (count === 1 ? "1 product uses" : `${count} products use`);

/** Every product column that points to a dropdown list. */
const OPTION_COLUMNS = ["type_id", "language_id", "rarity_id", "condition_id", "sealed_kind_id", "grader_id"] as const;

export async function saveCategory(
  id: string | null,
  input: CategoryInput,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const parsed = categoryInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const c = parsed.data;
    const values = {
      name_nl: c.nameNl,
      name_en: c.nameEn,
      parent_id: c.parentId,
      image_path: c.imagePath,
      rule: c.rule,
      rule_option_id: c.rule === "type" || c.rule === "language" ? c.ruleOptionId : null,
      show_in_menu: c.showInMenu,
      show_on_home: c.showOnHome,
    };

    if (id) {
      const { data, error } = await db
        .from("categories").update(values).eq("id", z.uuid().parse(id)).is("deleted_at", null).select("id");
      // The database allows two levels only.
      if (error?.code === "23514") throw new UserError("This category has subcategories, so it has to stay a main category.");
      if (!must({ data, error }).length) throw new UserError("This category was deleted. You can restore it from the trash.");
      return { id };
    }

    const base = slugify(c.nameEn || c.nameNl);
    const taken = must(await db.from("categories").select("slug").like("slug", `${base}%`));
    const siblings = db.from("categories").select("position").order("position", { ascending: false }).limit(1);
    const last = must(await (c.parentId ? siblings.eq("parent_id", c.parentId) : siblings.is("parent_id", null)));
    const created = must(
      await db
        .from("categories")
        .insert({ ...values, slug: uniqueSlug(base, taken.map((t) => t.slug)), position: (last[0]?.position ?? -1) + 1 })
        .select("id")
        .single(),
    );
    return { id: created.id };
  });
}

export async function trashCategory(categoryId: string): Promise<ActionResult> {
  return adminAction(async (db) => {
    const id = z.uuid().parse(categoryId);
    const [used, children] = await Promise.all([
      db.from("products").select("id", { count: "exact", head: true }).eq("set_id", id).is("deleted_at", null),
      db.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id).is("deleted_at", null),
    ]);
    if (used.error ?? children.error) throw new Error("Could not check whether the category is in use");
    if (used.count) throw new UserError(`${products(used.count)} this set. Move or delete them first.`);
    if (children.count) throw new UserError("This category still has subcategories. Move or delete them first.");
    must(await db.from("categories").update({ deleted_at: new Date().toISOString() }).eq("id", id).select("id"));
    return {};
  });
}

export async function saveOption(
  id: string | null,
  input: OptionInput,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const parsed = optionInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const { list, nameNl, nameEn, color, form } = parsed.data;
    const values = { name_nl: nameNl, name_en: nameEn, color: list === "badge" ? color : null };

    if (id) {
      // The kind of form stays as it is: products of this type were filled in for it.
      must(await db.from("list_options").update(values).eq("id", z.uuid().parse(id)).eq("list", list).select("id").single());
      return { id };
    }

    const existing = must(await db.from("list_options").select("slug, position, name_nl, deleted_at").eq("list", list));
    if (existing.some((o) => !o.deleted_at && o.name_nl.toLowerCase() === nameNl.toLowerCase())) {
      throw new UserError(`"${nameNl}" is already in this list.`);
    }
    const position = Math.max(-1, ...existing.map((o) => o.position)) + 1;
    const created = must(
      await db
        .from("list_options")
        .insert({ ...values, list, form: list === "type" ? form : null, position, slug: uniqueSlug(slugify(nameEn || nameNl), existing.map((o) => o.slug)) })
        .select("id")
        .single(),
    );
    return { id: created.id };
  });
}

export async function trashOption(optionId: string): Promise<ActionResult> {
  return adminAction(async (db) => {
    const id = z.uuid().parse(optionId);
    const [used, rules] = await Promise.all([
      db
        .from("products")
        .select("id", { count: "exact", head: true })
        .or(OPTION_COLUMNS.map((column) => `${column}.eq.${id}`).join(","))
        .is("deleted_at", null),
      db.from("categories").select("name_nl").eq("rule_option_id", id).is("deleted_at", null),
    ]);
    if (used.error) throw new Error(used.error.message);
    if (used.count) throw new UserError(`${products(used.count)} this option. Change them first.`);
    const category = must(rules)[0];
    if (category) throw new UserError(`The category "${category.name_nl}" is filled by this option. Change that first.`);
    must(await db.from("list_options").update({ deleted_at: new Date().toISOString() }).eq("id", id).select("id"));
    return {};
  });
}

const SORTED_TABLES = [
  "categories", "list_options", "hero_slides", "home_sections", "menu_items", "footer_columns", "footer_links",
] as const;

export async function saveOrder(
  table: (typeof SORTED_TABLES)[number],
  orderedIds: string[],
): Promise<ActionResult> {
  return adminAction(async (db) => {
    const { error } = await db.rpc("save_order", {
      p_table: z.enum(SORTED_TABLES).parse(table),
      p_ids: ids.parse(orderedIds),
    });
    if (error) throw new Error(error.message);
    return {};
  });
}

const TRASH_TABLES = [
  "products", "categories", "list_options", "pages", "hero_slides", "home_sections", "menu_items", "footer_columns", "footer_links",
] as const;
export type TrashTable = (typeof TRASH_TABLES)[number];

export async function restoreItem(table: TrashTable, itemId: string): Promise<ActionResult> {
  return adminAction(async (db) => {
    const id = z.uuid().parse(itemId);
    const restore = { deleted_at: null };

    // Bring back what the item needs first, such as the set of a card.
    if (table === "products") {
      const p = must(await db.from("products").select(`set_id, ${OPTION_COLUMNS.join(", ")}` as "*").eq("id", id).single());
      const options = OPTION_COLUMNS.map((column) => p[column]).filter((o) => o !== null);
      if (p.set_id) must(await db.from("categories").update(restore).eq("id", p.set_id).select("id"));
      must(await db.from("list_options").update(restore).in("id", options).select("id"));
    } else if (table === "categories") {
      const c = must(await db.from("categories").select("parent_id, rule_option_id").eq("id", id).single());
      if (c.parent_id) must(await db.from("categories").update(restore).eq("id", c.parent_id).select("id"));
      if (c.rule_option_id) must(await db.from("list_options").update(restore).eq("id", c.rule_option_id).select("id"));
    } else if (table === "footer_links") {
      const link = must(await db.from("footer_links").select("column_id").eq("id", id).single());
      must(await db.from("footer_columns").update(restore).eq("id", link.column_id).select("id"));
    }
    must(await db.from(z.enum(TRASH_TABLES).parse(table)).update(restore).eq("id", id).select("id"));
    return {};
  });
}
