import { z } from "zod";

/** Formatted text as the editor stores it: a tree of blocks, never HTML. */
export type RichNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: RichNode[];
};

const hasContent = (node: RichNode): boolean =>
  !!node.text?.trim() || node.type === "image" || (node.content ?? []).some(hasContent);

/** Null for a missing or empty text, so an empty section stays hidden. */
export function richText(value: unknown): RichNode | null {
  const doc = value as RichNode | null;
  return doc && typeof doc === "object" && doc.type === "doc" && hasContent(doc) ? doc : null;
}

/**
 * What is inside is checked when it is shown: unknown blocks and links are left out there.
 * The round trip through JSON drops what the editor adds but a database cannot store.
 */
export const richTextInput = z
  .unknown()
  .transform((value) => JSON.stringify(value ?? null))
  .refine((json) => json.length < 200_000, "This text is too long.")
  .transform((json) => richText(JSON.parse(json)));
