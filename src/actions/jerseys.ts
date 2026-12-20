"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import { firstIssue, ids, type JerseyInput, jerseyInput } from "@/lib/admin-input";
import { type Status, STATUSES } from "@/lib/catalog";
import { IMAGE_BUCKET, imageUrl } from "@/lib/images";
import { jerseySlug, uniqueSlug } from "@/lib/slug";
import type { adminDb } from "@/lib/supabase/admin";

type Db = ReturnType<typeof adminDb>;

const UPLOAD_TYPES = { "image/webp": "webp", "image/jpeg": "jpg" } as const;
export type UploadType = keyof typeof UPLOAD_TYPES;

/** Short-lived links that let the browser send photos straight to storage. */
export async function createUploads(
  types: UploadType[],
): Promise<ActionResult<{ uploads: { path: string; uploadUrl: string; url: string }[] }>> {
  return adminAction(
    async (db) => {
      const checked = z.array(z.enum(["image/webp", "image/jpeg"])).min(1).max(10).parse(types);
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

async function newSlug(db: Db, jersey: Pick<JerseyInput, "clubId" | "seasonId" | "typeId">) {
  const optionName = async (id: string | null) => {
    if (!id) return null;
    const row = must(await db.from("list_options").select("name_nl, name_en").eq("id", id).single());
    return row.name_en || row.name_nl;
  };
  const [club, season, type] = await Promise.all([
    db.from("categories").select("name_nl, name_en").eq("id", jersey.clubId).is("deleted_at", null).maybeSingle(),
    optionName(jersey.seasonId),
    optionName(jersey.typeId),
  ]);
  if (!club.data) throw new UserError("This club no longer exists. Choose another one.");

  const base = jerseySlug({ club: club.data.name_en || club.data.name_nl, season, type });
  const taken = must(await db.from("jerseys").select("slug").like("slug", `${base}%`));
  return uniqueSlug(base, taken.map((j) => j.slug));
}

export async function saveJersey(
  id: string | null,
  input: JerseyInput,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const parsed = jerseyInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const jersey = parsed.data;

    const save = async () =>
      db.rpc("save_jersey", {
        // The generated type leaves out that this is null for a new jersey.
        p_id: (id && z.uuid().parse(id)) as string,
        p_jersey: {
          slug: id ? null : await newSlug(db, jersey),
          club_id: jersey.clubId,
          type_id: jersey.typeId,
          season_id: jersey.seasonId,
          condition_id: jersey.conditionId,
          size_id: jersey.sizeId,
          is_retro: jersey.isRetro,
          price_eur: jersey.price,
          sale_price_eur: jersey.salePrice,
          status: jersey.status,
          featured: jersey.featured,
          player_name: jersey.playerName || null,
          player_number: jersey.playerNumber || null,
          condition_notes_nl: jersey.conditionNotesNl,
          condition_notes_en: jersey.conditionNotesEn,
          description_nl: jersey.descriptionNl,
          description_en: jersey.descriptionEn,
        },
        p_images: jersey.images.map((image) => ({
          storage_path: image.path,
          preview_path: image.previewPath,
          width: image.width,
          height: image.height,
        })),
        p_category_ids: jersey.categoryIds,
        p_badge_ids: jersey.badgeIds,
      });

    let saved = await save();
    // Two jerseys saved at the same moment can pick the same link name. Pick a new one once.
    if (saved.error?.code === "23505" && !id) saved = await save();
    if (saved.error?.code === "23503") {
      throw new UserError("One of your choices was deleted in the meantime. Reload the page and choose again.");
    }
    if (saved.error?.code === "P0002") {
      throw new UserError("This jersey was deleted. You can restore it from the trash.");
    }
    return { id: must(saved) };
  });
}

export async function setJerseyStatus(jerseyIds: string[], status: Status): Promise<ActionResult> {
  return adminAction(async (db) => {
    must(
      await db
        .from("jerseys")
        .update({ status: z.enum(STATUSES).parse(status) })
        .in("id", ids.parse(jerseyIds))
        .select("id"),
    );
    return {};
  });
}

export async function trashJerseys(jerseyIds: string[]): Promise<ActionResult> {
  return adminAction(async (db) => {
    must(
      await db
        .from("jerseys")
        .update({ deleted_at: new Date().toISOString() })
        .in("id", ids.parse(jerseyIds))
        .select("id"),
    );
    return {};
  });
}

/** The copy starts as available and shares the photos until they are changed. */
export async function duplicateJersey(jerseyId: string): Promise<ActionResult<{ id: string }>> {
  return adminAction(async (db) => {
    const source = must(
      await db
        .from("jerseys")
        .select("*, images:jersey_images(*), links:jersey_categories(category_id), badges:jersey_badges(badge_id)")
        .eq("id", z.uuid().parse(jerseyId))
        .is("deleted_at", null)
        .single(),
    );
    const { images, links, badges, ...jersey } = source;
    const slug = await newSlug(db, {
      clubId: jersey.club_id, seasonId: jersey.season_id, typeId: jersey.type_id,
    });
    const id = must(
      await db.rpc("save_jersey", {
        p_id: null as unknown as string,
        p_jersey: { ...jersey, slug, status: "available" },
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
