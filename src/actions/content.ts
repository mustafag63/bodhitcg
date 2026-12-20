"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import { CONTENT, type ContentInput, type ContentTable, firstIssue } from "@/lib/admin-input";

const tableName = z.enum(Object.keys(CONTENT) as [ContentTable, ...ContentTable[]]);

/** The tables have different columns. The rules in CONTENT decide what goes into each. */
const asOne = (table: ContentTable) => tableName.parse(table) as "home_sections";

export async function saveContent<T extends ContentTable>(
  table: T,
  id: string | null,
  input: ContentInput<T>,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const name = asOne(table);
    const parsed = CONTENT[name].safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const values: Record<string, unknown> = { ...parsed.data };

    if (table === "pages" && id) {
      // The homepage and the overview keep their own address.
      const page = must(await db.from("pages").select("system_key, slug").eq("id", id).single());
      if (page.system_key) values.slug = page.slug;
    }

    let saved;
    if (id) {
      saved = await db.from(name).update(values as never).eq("id", z.uuid().parse(id)).is("deleted_at", null).select("id");
    } else {
      if (table !== "pages") {
        const last = must(await db.from(name).select("position").order("position", { ascending: false }).limit(1));
        values.position = (last[0]?.position ?? -1) + 1;
      }
      saved = await db.from(name).insert(values as never).select("id");
    }
    if (saved.error?.code === "23505") {
      throw new UserError("Another page already uses this address. It can also be a page in the trash.");
    }
    const row = must(saved)[0];
    if (!row) throw new UserError("This was deleted in the meantime. You can restore it from the trash.");
    return { id: row.id };
  });
}

export async function setActive(table: ContentTable, id: string, active: boolean): Promise<ActionResult> {
  return adminAction(async (db) => {
    z.enum(["hero_slides", "home_sections", "menu_items", "pages"]).parse(table);
    must(await db.from(asOne(table)).update({ active: z.boolean().parse(active) }).eq("id", z.uuid().parse(id)).select("id"));
    return {};
  });
}

export async function trashContent(table: ContentTable, id: string): Promise<ActionResult> {
  return adminAction(async (db) => {
    const { error } = await db
      .from(asOne(table))
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", z.uuid().parse(id))
      .select("id");
    if (error?.code === "23514") throw new UserError("This page is part of the site and cannot be deleted.");
    if (error) throw new Error(error.message);
    return {};
  });
}
