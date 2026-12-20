"use client";

import { useOptimistic, useTransition } from "react";
import { setActive } from "@/actions/content";
import { Switch } from "@/components/ui/switch";
import { runAction } from "./run-action";

export function PageSwitch({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [shown, setShown] = useOptimistic(active);
  const [, startTransition] = useTransition();
  return (
    <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
      <Switch
        aria-label={`Show ${name}`}
        checked={shown}
        onCheckedChange={(on) =>
          startTransition(async () => {
            setShown(on);
            await runAction(setActive("pages", id, on), on ? "Shown on the site ✓" : "Hidden ✓");
          })
        }
      />
    </label>
  );
}
