"use client";

import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";

/** Runs a server action and always tells the owner how it ended. Null means it failed. */
export async function runAction<T extends object>(
  action: Promise<ActionResult<T>>,
  success: string | null = "Saved ✓",
): Promise<({ ok: true } & T) | null> {
  try {
    const result = await action;
    if (result.ok) {
      if (success) toast.success(success);
      return result;
    }
    toast.error(result.error, { duration: 8000 });
  } catch {
    toast.error("No connection. Check your internet and try again.", { duration: 8000 });
  }
  return null;
}
