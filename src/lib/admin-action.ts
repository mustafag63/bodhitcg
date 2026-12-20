import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { isAdmin } from "@/lib/auth/session";
import { adminDb } from "@/lib/supabase/admin";
import type { ActionResult } from "./action-result";

/** Every cached read on the public site carries this tag. */
export const SITE_TAG = "site";

/** An error whose message is meant for the owner. */
export class UserError extends Error {}

type Db = ReturnType<typeof adminDb>;

/**
 * Wraps every admin server action: checks the session first, and turns failures into a
 * message. It does not redirect when logged out, because that would lose a filled-in form.
 */
export async function adminAction<T extends object>(
  run: (db: Db) => Promise<T>,
  options: { refresh?: boolean } = {},
): Promise<ActionResult<T>> {
  if (!(await isAdmin())) {
    return {
      ok: false,
      error: "You are logged out. Log in again in a new tab, then come back and save.",
    };
  }
  try {
    const result = await run(adminDb());
    if (options.refresh !== false) {
      updateTag(SITE_TAG);
      revalidatePath("/", "layout");
    }
    return { ok: true, ...result };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong and nothing was saved. Try again." };
  }
}

/** Unwraps a database answer, or throws so adminAction can report it. */
export function must<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}
