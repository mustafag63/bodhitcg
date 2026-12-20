"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import {
  type CategoryInput, categoryInput, firstIssue, ids, type OptionInput, optionInput,
} from "@/lib/admin-input";
import { slugify, uniqueSlug } from "@/lib/slug";

const jerseys = (count: number) => (count === 1 ? "1 jersey uses" : `${count} jerseys use`);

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
      rule_option_id: c.rule === "condition" ? c.ruleOptionId : null,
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
      db.from("jerseys").select("id", { count: "exact", head: true }).eq("club_id", id).is("deleted_at", null),
      db.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id).is("deleted_at", null),
    ]);
    if (used.error ?? children.error) throw new Error("Could not check whether the category is in use");
    if (used.count) throw new UserError(`${jerseys(used.count)} this club. Move or delete them first.`);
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
    const { list, nameNl, nameEn, color } = parsed.data;
    const values = { name_nl: nameNl, name_en: nameEn, color: list === "badge" ? color : null };

    if (id) {
      must(await db.from("list_options").update(values).eq("id", z.uuid().parse(id)).eq("list", list).select("id").single());
      return { id };
    }

    const existing = must(await db.from("list_options").select("slug, position, name_nl, deleted_at").eq("list", list));
    if (existing.some((o) => !o.deleted_at && o.name_nl.toLowerCase() === nameNl.toLowerCase())) {
      throw new UserError(`"${nameNl}" is already in this list.`);
    }
    // New seasons go on top, everything else at the end.
    const positions = existing.map((o) => o.position);
    const position = list === "season" ? Math.min(1, ...positions) - 1 : Math.max(-1, ...positions) + 1;
    const created = must(
      await db
        .from("list_options")
        .insert({ ...values, list, position, slug: uniqueSlug(slugify(nameEn || nameNl), existing.map((o) => o.slug)) })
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
        .from("jerseys")
        .select("id", { count: "exact", head: true })
        .or(`type_id.eq.${id},season_id.eq.${id},condition_id.eq.${id},size_id.eq.${id}`)
        .is("deleted_at", null),
      db.from("categories").select("name_nl").eq("rule_option_id", id).is("deleted_at", null),
    ]);
    if (used.error) throw new Error(used.error.message);
    if (used.count) throw new UserError(`${jerseys(used.count)} this option. Change them first.`);
    const category = must(rules)[0];
    if (category) throw new UserError(`The category "${category.name_nl}" is filled by this option. Change that first.`);
    must(await db.from("list_options").update({ deleted_at: new Date().toISOString() }).eq("id", id).select("id"));
    return {};
  });
}

export async function saveOrder(
  table: "categories" | "list_options",
  orderedIds: string[],
): Promise<ActionResult> {
  return adminAction(async (db) => {
    const { error } = await db.rpc("save_order", {
      p_table: z.enum(["categories", "list_options"]).parse(table),
      p_ids: ids.parse(orderedIds),
    });
    if (error) throw new Error(error.message);
    return {};
  });
}

const TRASH_TABLES = ["jerseys", "categories", "list_options"] as const;
export type TrashTable = (typeof TRASH_TABLES)[number];

export async function restoreItem(table: TrashTable, itemId: string): Promise<ActionResult> {
  return adminAction(async (db) => {
    const id = z.uuid().parse(itemId);
    const restore = { deleted_at: null };

    // Bring back what the item needs first, such as the club of a jersey.
    if (table === "jerseys") {
      const j = must(
        await db.from("jerseys").select("club_id, type_id, season_id, condition_id, size_id").eq("id", id).single(),
      );
      const options = [j.type_id, j.season_id, j.condition_id, j.size_id].filter((o) => o !== null);
      must(await db.from("categories").update(restore).eq("id", j.club_id).select("id"));
      if (options.length) must(await db.from("list_options").update(restore).in("id", options).select("id"));
    } else if (table === "categories") {
      const c = must(await db.from("categories").select("parent_id, rule_option_id").eq("id", id).single());
      if (c.parent_id) must(await db.from("categories").update(restore).eq("id", c.parent_id).select("id"));
      if (c.rule_option_id) must(await db.from("list_options").update(restore).eq("id", c.rule_option_id).select("id"));
    }
    must(await db.from(z.enum(TRASH_TABLES).parse(table)).update(restore).eq("id", id).select("id"));
    return {};
  });
}
