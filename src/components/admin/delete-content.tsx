"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { trashContent } from "@/actions/content";
import { Button } from "@/components/ui/button";
import type { ContentTable } from "@/lib/admin-input";
import { ConfirmDialog } from "./confirm-dialog";
import { runAction } from "./run-action";

export function DeleteContent({ table, id, what, back }: { table: ContentTable; id: string; what: string; back: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="lg" className="text-destructive" aria-label={`Delete ${what}`} onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        <span className="max-sm:hidden">Delete</span>
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Delete this ${what}?`}
        description="It disappears from the site right away. You can restore it from the trash for 30 days."
        action="Move to trash"
        onConfirm={async () => {
          if (await runAction(trashContent(table, id), "Moved to trash ✓")) router.replace(back);
        }}
      />
    </>
  );
}
