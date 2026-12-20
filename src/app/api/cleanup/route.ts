import { handleSchedule } from "@vercel/schedules";
import { IMAGE_BUCKET } from "@/lib/images";
import { adminDb } from "@/lib/supabase/admin";

const DAYS_IN_TRASH = 30;

/**
 * Runs once a day (see vercel.json). Vercel keeps this function private. Even if someone
 * could call it, it only removes what is due for removal anyway.
 */
export const POST = handleSchedule(async () => {
  const db = adminDb();

  const purged = await db.rpc("purge_trash", { p_days: DAYS_IN_TRASH });
  if (purged.error) throw new Error(`Emptying the trash failed: ${purged.error.message}`);

  const unused = await db.rpc("unused_files");
  if (unused.error) throw new Error(`Finding unused files failed: ${unused.error.message}`);
  if (unused.data.length) {
    const removed = await db.storage.from(IMAGE_BUCKET).remove(unused.data);
    if (removed.error) throw new Error(`Removing files failed: ${removed.error.message}`);
  }
  console.log(`Cleanup: ${purged.data} items and ${unused.data.length} files removed`);
});
