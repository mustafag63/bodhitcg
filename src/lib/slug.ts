/** "Flabébé 12/131" becomes "flabebe-12-131". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ł/g, "l")
    .replace(/đ/g, "d")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Adds -2, -3 and so on when the slug is already in use. */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const root = base || "item";
  if (!used.has(root)) return root;
  let n = 2;
  while (used.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

/** "charizard-ex-199-165-151-psa-10" */
export function productSlug(parts: { name: string; number?: string | null; set?: string | null; grade?: string | null }) {
  return slugify([parts.name, parts.number, parts.set, parts.grade].filter(Boolean).join(" ")).slice(0, 90).replace(/-$/, "");
}
