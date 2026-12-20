"use client";

import { saveSettings } from "@/actions/settings";
import { FormCard, SwitchField } from "./field";
import { runAction } from "./run-action";
import { Button } from "@/components/ui/button";
import { TextPair } from "./text-pair";
import { useForm } from "./use-form";

type Values = { announcement_active: boolean; announcement_nl: string; announcement_en: string };

/** The colored bar above the menu. */
export function AnnouncementForm({ initial }: { initial: Values }) {
  const { values, set, submit, dirty, saving } = useForm<Values>(initial, (v) => runAction(saveSettings(v)));
  return (
    <form onSubmit={submit}>
      <FormCard title="Announcement bar">
        <SwitchField id="announcement_active" label="Show the bar" help="A colored line above the menu, on every page." checked={values.announcement_active} onChange={(on) => set("announcement_active", on)} />
        {values.announcement_active && <TextPair name="announcement" label="Text" values={values} onChange={set} maxLength={160} />}
        <Button type="submit" size="lg" className="justify-self-end" disabled={!dirty || saving}>{saving ? "Saving..." : "Save"}</Button>
      </FormCard>
    </form>
  );
}
