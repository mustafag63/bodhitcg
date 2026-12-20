"use server";

import type { ActionResult } from "@/lib/action-result";
import { adminAction, must, UserError } from "@/lib/admin-action";
import { type ContactInput, contactInput, firstIssue, type SettingsInput, settingsInput } from "@/lib/admin-input";

export async function saveContact(input: ContactInput): Promise<ActionResult> {
  return adminAction(async (db) => {
    const parsed = contactInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    const c = parsed.data;
    must(
      await db
        .from("site_settings")
        .update({
          whatsapp_number: c.whatsapp,
          instagram_handle: c.instagram,
          email: c.email,
          message_template_nl: c.messageNl,
          message_template_en: c.messageEn,
        })
        .eq("id", true)
        .select("id")
        .single(),
    );
    return {};
  });
}

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  return adminAction(async (db) => {
    const parsed = settingsInput.safeParse(input);
    if (!parsed.success) throw new UserError(firstIssue(parsed.error));
    must(await db.from("site_settings").update(parsed.data).eq("id", true).select("id").single());
    return {};
  });
}
