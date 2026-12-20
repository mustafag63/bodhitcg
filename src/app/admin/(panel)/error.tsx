"use client";

import { Button } from "@/components/ui/button";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-6">
      <h1 className="text-xl font-bold">This page could not load</h1>
      <p className="mt-1 text-muted-foreground">
        Check your internet connection and try again. Nothing you saved earlier is lost.
      </p>
      <Button className="mt-4" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
