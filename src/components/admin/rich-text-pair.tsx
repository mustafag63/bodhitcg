"use client";

import dynamic from "next/dynamic";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RichNode } from "@/lib/rich-text";

// The editor is large, so it only loads on screens that use it.
const RichTextEditor = dynamic(() => import("./rich-text-editor").then((m) => m.RichTextEditor), {
  ssr: false,
  loading: () => <div className="min-h-60 animate-pulse rounded-lg border bg-muted" />,
});

/** Formatted text in Dutch and English. */
export function RichTextPair({
  nl,
  en,
  onChange,
  onBusyChange,
}: {
  nl: RichNode | null;
  en: RichNode | null;
  onChange: (key: "body_nl" | "body_en", value: RichNode) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  return (
    <Tabs defaultValue="nl">
      <TabsList className="h-11">
        <TabsTrigger value="nl" className="px-5">Dutch</TabsTrigger>
        <TabsTrigger value="en" className="px-5">English</TabsTrigger>
      </TabsList>
      <TabsContent value="nl" className="mt-3">
        <RichTextEditor label="Text in Dutch" value={nl} onChange={(value) => onChange("body_nl", value)} onBusyChange={onBusyChange} />
      </TabsContent>
      <TabsContent value="en" className="mt-3">
        <RichTextEditor label="Text in English" value={en} onChange={(value) => onChange("body_en", value)} onBusyChange={onBusyChange} />
        <p className="mt-1.5 text-sm text-muted-foreground">Leave empty to show the Dutch text.</p>
      </TabsContent>
    </Tabs>
  );
}
