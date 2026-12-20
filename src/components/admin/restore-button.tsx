"use client";

import { RotateCcw } from "lucide-react";
import { useTransition } from "react";
import { restoreItem, type TrashTable } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import { runAction } from "./run-action";

export function RestoreButton({ table, id, name }: { table: TrashTable; id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      aria-label={`Restore ${name}`}
      onClick={() => startTransition(async () => void (await runAction(restoreItem(table, id), "Restored ✓")))}
    >
      <RotateCcw aria-hidden />
      Restore
    </Button>
  );
}
