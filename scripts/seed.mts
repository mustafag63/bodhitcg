// Sample content, so the design can be judged before real products are added.
//   pnpm seed            add or refresh the samples
//   pnpm seed --remove   remove the samples again, and nothing else
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { productSlug, slugify } from "../src/lib/slug";
import type { Database } from "../src/lib/supabase/types";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
}
const db = createClient<Database>(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const bucket = db.storage.from("products");

/** Everything the seed creates lives under this folder or carries this prefix. */
const PREFIX = "sample";

function must<T>({ data, error }: { data: T; error: { message: string } | null }, what: string) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data as NonNullable<T>;
}

// Artwork: made-up cards and boxes with plain shapes. No real card art, names or logos. -----

type Art = { from: string; to: string; shape: "peaks" | "waves" | "rays" | "orbs" };

function scene({ shape }: Art, w: number, h: number) {
  const at = (x: number, y: number) => `${(x * w).toFixed(0)} ${(y * h).toFixed(0)}`;
  return {
    peaks: `<circle cx="${w * 0.7}" cy="${h * 0.28}" r="${w * 0.13}" fill="#fff" opacity=".85"/>
      <path d="M${at(0, 0.85)} L${at(0.3, 0.35)} L${at(0.55, 0.75)} L${at(0.75, 0.48)} L${at(1, 0.8)} L${at(1, 1)} L${at(0, 1)} Z" fill="#000" opacity=".35"/>
      <path d="M${at(0, 1)} L${at(0.2, 0.62)} L${at(0.45, 0.9)} L${at(0.65, 0.66)} L${at(1, 1)} Z" fill="#000" opacity=".4"/>`,
    waves: [0.4, 0.55, 0.7, 0.85]
      .map((y, i) => `<path d="M${at(0, y)} Q${at(0.25, y - 0.14)} ${at(0.5, y)} T${at(1, y)} L${at(1, 1)} L${at(0, 1)} Z" fill="#fff" opacity="${0.12 + i * 0.07}"/>`)
      .join(""),
    rays: `${Array.from({ length: 12 }, (_, i) => `<path d="M${at(0.5, 0.5)} L${at(0.47, -0.7)} L${at(0.53, -0.7)} Z" transform="rotate(${i * 30} ${w / 2} ${h / 2})" fill="#fff" opacity=".3"/>`).join("")}
      <circle cx="${w / 2}" cy="${h / 2}" r="${w * 0.16}" fill="#fff" opacity=".9"/>`,
    orbs: [[0.3, 0.35, 0.2], [0.68, 0.3, 0.12], [0.6, 0.68, 0.24], [0.24, 0.76, 0.1]]
      .map(([x, y, r], i) => `<circle cx="${x * w}" cy="${y * h}" r="${r * w}" fill="#fff" opacity="${0.25 + i * 0.12}"/>`)
      .join(""),
  }[shape];
}

const gradient = (art: Art, id: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${art.from}"/><stop offset="1" stop-color="${art.to}"/></linearGradient>`;
const svg = (w: number, h: number, body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;

/** 63 by 88, like a real card. */
const CARD = { w: 1008, h: 1408 };

function cardBody(art: Art, id: string) {
  const { w, h } = CARD;
  return `<rect width="${w}" height="${h}" rx="48" fill="#e9e4f2"/>
    <rect x="36" y="36" width="${w - 72}" height="${h - 72}" rx="24" fill="url(#${id})"/>
    <svg x="84" y="180" width="${w - 168}" height="600" viewBox="0 0 840 600"><rect width="840" height="600" fill="#000" opacity=".18"/>${scene(art, 840, 600)}</svg>
    <rect x="84" y="84" width="420" height="56" rx="12" fill="#fff" opacity=".9"/><circle cx="${w - 118}" cy="112" r="32" fill="#fff" opacity=".9"/>
    ${[850, 920, 990, 1130, 1200].map((y, i) => `<rect x="84" y="${y}" width="${[840, 780, 520, 840, 620][i]}" height="32" rx="10" fill="#fff" opacity="${i < 3 ? 0.55 : 0.35}"/>`).join("")}`;
}
const cardFront = (art: Art) => svg(CARD.w, CARD.h, cardBody(art, "g"), gradient(art, "g"));
const cardBack = () =>
  svg(CARD.w, CARD.h, `<rect width="${CARD.w}" height="${CARD.h}" rx="48" fill="#e9e4f2"/><rect x="36" y="36" width="${CARD.w - 72}" height="${CARD.h - 72}" rx="24" fill="#3b2d63"/>
    ${[460, 360, 260, 160].map((r, i) => `<rect x="${504 - r * 0.8}" y="${704 - r * 1.15}" width="${r * 1.6}" height="${r * 2.3}" rx="${r / 6}" fill="none" stroke="#fff" stroke-width="10" opacity="${0.2 + i * 0.15}"/>`).join("")}`);

function slab(art: Art, label: string) {
  const [w, h] = [1000, 1620];
  return svg(w, h, `<rect width="${w}" height="${h}" fill="#2b2240"/><rect x="60" y="50" width="880" height="1520" rx="50" fill="#f4f6fa" opacity=".92"/>
    <rect x="110" y="100" width="780" height="210" rx="14" fill="#fff" stroke="#8b7fb0" stroke-width="10"/>
    <text x="150" y="200" font-family="Helvetica, Arial" font-weight="700" font-size="60" fill="#2b2240">SAMPLE</text>
    <text x="150" y="270" font-family="Helvetica, Arial" font-size="44" fill="#5d5478">Not a real slab</text>
    <text x="850" y="250" text-anchor="end" font-family="Helvetica, Arial" font-weight="700" font-size="130" fill="#2b2240">${label}</text>
    <svg x="130" y="370" width="740" height="1034" viewBox="0 0 ${CARD.w} ${CARD.h}">${cardBody(art, "g")}</svg>`, gradient(art, "g"));
}

function box(art: Art) {
  return svg(1200, 1200, `<rect width="1200" height="1200" fill="#2b2240"/><ellipse cx="600" cy="1010" rx="430" ry="46" fill="#000" opacity=".4"/>
    <path d="M180 330 L760 250 L760 1000 L180 930 Z" fill="url(#g)"/><path d="M760 250 L1020 340 L1020 930 L760 1000 Z" fill="${art.to}"/><path d="M760 250 L1020 340 L1020 930 L760 1000 Z" fill="#000" opacity=".35"/>
    <path d="M180 330 L440 270 L1020 340 L760 250 Z" fill="#fff" opacity=".35"/>
    <svg x="240" y="400" width="460" height="420" viewBox="0 0 460 420">${scene(art, 460, 420)}</svg>
    <path d="M240 860 L700 890 L700 920 L240 890 Z" fill="#fff" opacity=".8"/>`, gradient(art, "g"));
}

function fan(arts: Art[], w: number, h: number) {
  const each = h * 0.5;
  const middle = (arts.length - 1) / 2;
  return arts
    .map((art, i) => `<g transform="translate(${w * 0.67 + (i - middle) * each * 0.62} ${h * 0.55 + Math.abs(i - middle) * 34}) rotate(${(i - middle) * 11}) scale(${(each * 1.4) / CARD.h}) translate(${-CARD.w / 2} ${-CARD.h / 2})">${cardBody(art, `g${i}`)}</g>`)
    .join("");
}
const slide = (arts: Art[]) =>
  svg(1800, 1000, `<rect width="1800" height="1000" fill="#14101f"/>${fan(arts, 1800, 1000)}`, arts.map((a, i) => gradient(a, `g${i}`)).join(""));

async function upload(path: string, body: Buffer, contentType: string) {
  must(await bucket.upload(path, body, { contentType, upsert: true, cacheControl: "31536000" }), path);
}

// Content ---------------------------------------------------------------------

const ART: Record<string, Art> = {
  ember: { from: "#ff8a3d", to: "#b3163c", shape: "peaks" },
  tide: { from: "#45c4f5", to: "#1a3fb0", shape: "waves" },
  volt: { from: "#ffe14d", to: "#e08a00", shape: "rays" },
  moss: { from: "#7ddc6f", to: "#0f7a5a", shape: "orbs" },
  dusk: { from: "#b78bff", to: "#4a1fa8", shape: "rays" },
  rose: { from: "#ff9fc6", to: "#b02a7c", shape: "orbs" },
  steel: { from: "#c3cede", to: "#55627c", shape: "peaks" },
};

/** Sets used by the samples. The eras are part of the starter content. */
const sets = [
  { slug: "151", name: "151", era: "scarlet-violet" },
  { slug: "obsidian-flames", name: "Obsidian Flames", era: "scarlet-violet" },
  { slug: "evolving-skies", name: "Evolving Skies", era: "sword-shield" },
  { slug: "base-set", name: "Base Set", era: "vintage" },
  { slug: "jungle", name: "Jungle", era: "vintage" },
];

type Sample = {
  name: string;
  type: "single" | "graded" | "sealed" | "lot";
  set?: string;
  number?: string;
  language?: string;
  rarity?: string;
  condition?: string;
  kind?: string;
  grader?: string;
  grade?: number;
  cert?: string;
  variants?: ("is_holo" | "is_reverse_holo" | "is_first_edition" | "is_shadowless")[];
  quantity?: number;
  reserved?: number;
  price: number | null;
  sale?: number;
  featured?: boolean;
  badge?: string;
  daysAgo: number;
  art: Art;
  notes?: [nl: string, en: string];
};

const samples: Sample[] = [
  {
    name: "Voorbeeld Vuurdraak ex", type: "single", set: "151", number: "199/165", language: "en",
    rarity: "special-illustration-rare", condition: "near-mint", variants: ["is_holo"], price: 285, featured: true,
    badge: "showpiece", daysAgo: 1, art: ART.ember,
    notes: ["Strakke randen, één klein wit puntje op de achterkant.", "Clean edges, one tiny white dot on the back."],
  },
  {
    name: "Voorbeeld Zeeslang", type: "graded", set: "evolving-skies", number: "215/203", language: "en",
    rarity: "hyper-secret-rare", grader: "psa", grade: 10, cert: "00000001", variants: ["is_holo"], price: 890,
    featured: true, daysAgo: 2, art: ART.tide,
  },
  {
    name: "Voorbeeld Booster Box", type: "sealed", set: "obsidian-flames", language: "en", kind: "booster-box",
    quantity: 6, reserved: 1, price: 165, sale: 149, daysAgo: 3, art: ART.dusk,
  },
  {
    name: "Voorbeeld Donderwolk", type: "single", set: "base-set", number: "58/102", language: "en", rarity: "common",
    condition: "lightly-played", variants: ["is_first_edition", "is_shadowless"], price: null, featured: true,
    daysAgo: 5, art: ART.volt,
    notes: ["Lichte slijtage langs de bovenrand.", "Light wear along the top edge."],
  },
  {
    name: "Voorbeeld Bloemengeest", type: "single", set: "151", number: "182/165", language: "jp",
    rarity: "illustration-rare", condition: "mint", variants: ["is_holo"], quantity: 2, reserved: 2, price: 42,
    daysAgo: 6, art: ART.rose,
  },
  {
    name: "Voorbeeld Boswachter", type: "single", set: "obsidian-flames", number: "012/197", language: "nl",
    rarity: "uncommon", condition: "near-mint", variants: ["is_reverse_holo"], quantity: 4, price: 2.5, daysAgo: 8, art: ART.moss,
  },
  {
    name: "Voorbeeld Nachtuil", type: "graded", set: "jungle", number: "10/64", language: "en", rarity: "holo-rare",
    grader: "bgs", grade: 9.5, cert: "00000002", variants: ["is_holo", "is_first_edition"], quantity: 0, price: 640,
    daysAgo: 18, art: ART.dusk,
  },
  {
    name: "Voorbeeld Trainer Box", type: "sealed", set: "151", language: "en", kind: "elite-trainer-box", quantity: 2,
    price: 95, daysAgo: 21, art: ART.rose,
  },
  {
    name: "Voorbeeld Vintage lot, 50 kaarten", type: "lot", language: "en", price: 75, sale: 60, daysAgo: 26, art: ART.steel,
    notes: ["Gemengde staat, van Near Mint tot Moderately Played.", "Mixed condition, from Near Mint to Moderately Played."],
  },
];

const sampleSlug = (s: Sample) => `${PREFIX}-${productSlug({ name: s.name.replace("Voorbeeld ", ""), number: s.number })}`;

async function removeSamples() {
  // Files first: if this stops halfway, running it again still finds the rows.
  for (const folder of [...samples.map(sampleSlug), "slides"]) {
    const files = must(await bucket.list(`${PREFIX}/${folder}`), "list files");
    if (files.length) must(await bucket.remove(files.map((f) => `${PREFIX}/${folder}/${f.name}`)), "remove files");
  }
  must(await db.from("products").delete().in("slug", samples.map(sampleSlug)).select("id"), "products");
  must(await db.from("hero_slides").delete().like("image_path", `${PREFIX}/%`).select("id"), "slides");

  // Sample sets go too, unless a real product uses them by now.
  const inUse = new Set([
    ...must(await db.from("products").select("set_id"), "sets in use").map((p) => p.set_id),
    ...must(await db.from("product_categories").select("category_id"), "links").map((l) => l.category_id),
  ]);
  const found = must(await db.from("categories").select("id").in("slug", sets.map((s) => s.slug)), "sets");
  must(
    await db.from("categories").delete().in("id", found.map((s) => s.id).filter((id) => !inUse.has(id))).select("id"),
    "remove sets",
  );
  console.log("Samples removed.");
}

async function addSamples() {
  const categories = must(await db.from("categories").select("id, slug"), "categories");
  const categoryId = (slug: string) => categories.find((c) => c.slug === slug)?.id;
  const setIds = new Map<string, string>();
  for (const [position, { slug, name, era }] of sets.entries()) {
    // Existing sets are left as they are: the owner may have edited them.
    const existing = categoryId(slug);
    const id =
      existing ??
      must(
        await db
          .from("categories")
          .insert({ slug, name_nl: name, name_en: name, parent_id: categoryId(era) ?? null, position })
          .select("id")
          .single(),
        slug,
      ).id;
    setIds.set(slug, id);
  }

  const options = must(await db.from("list_options").select("id, list, slug"), "lists");
  const option = (list: string, slug: string) => {
    const match = options.find((o) => o.list === list && o.slug === slug);
    if (!match) throw new Error(`The list "${list}" has no "${slug}"`);
    return match.id;
  };
  const maybe = (list: string, slug?: string) => (slug ? option(list, slug) : null);

  for (const s of samples) {
    const slug = sampleSlug(s);
    const has = (variant: NonNullable<Sample["variants"]>[number]) => s.variants?.includes(variant) ?? false;
    const product = must(
      await db
        .from("products")
        .upsert(
          {
            slug,
            name: s.name,
            type_id: option("type", s.type),
            set_id: s.set ? setIds.get(s.set)! : null,
            card_number: s.number ?? null,
            language_id: maybe("language", s.language),
            rarity_id: maybe("rarity", s.rarity),
            condition_id: maybe("condition", s.condition),
            sealed_kind_id: maybe("sealed_kind", s.kind),
            grader_id: maybe("grader", s.grader),
            grade: s.grade ?? null,
            cert_number: s.cert ?? null,
            is_holo: has("is_holo"),
            is_reverse_holo: has("is_reverse_holo"),
            is_first_edition: has("is_first_edition"),
            is_shadowless: has("is_shadowless"),
            quantity: s.quantity ?? 1,
            reserved_quantity: s.reserved ?? 0,
            price_eur: s.price,
            sale_price_eur: s.sale ?? null,
            featured: s.featured ?? false,
            condition_notes_nl: s.notes?.[0] ?? "",
            condition_notes_en: s.notes?.[1] ?? "",
            description_nl: "Dit is een voorbeeld. Vervang het in de admin door een echt product.",
            description_en: "This is a sample. Replace it with a real product in the admin.",
            created_at: new Date(Date.now() - s.daysAgo * 86_400_000).toISOString(),
            deleted_at: null,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      slug,
    );

    const sides =
      s.type === "sealed" ? [box(s.art)]
      : s.type === "graded" ? [slab(s.art, String(s.grade)), cardBack()]
      : s.type === "lot" ? [svg(1200, 1200, `<rect width="1200" height="1200" fill="#2b2240"/><g transform="translate(56 210)">${fan([ART.steel, ART.moss, ART.volt], 800, 800)}</g>`, [ART.steel, ART.moss, ART.volt].map((a, i) => gradient(a, `g${i}`)).join(""))]
      : [cardFront(s.art), cardBack()];
    const images = [];
    for (const [position, side] of sides.entries()) {
      const art = sharp(Buffer.from(side)).flatten({ background: "#211a31" });
      const { width = 0, height = 0 } = await art.metadata();
      const path = `${PREFIX}/${slug}/${position + 1}`;
      await upload(`${path}.webp`, await art.clone().webp({ quality: 84 }).toBuffer(), "image/webp");
      await upload(`${path}.jpg`, await art.clone().resize({ width: 700 }).jpeg({ quality: 80 }).toBuffer(), "image/jpeg");
      images.push({ product_id: product.id, storage_path: `${path}.webp`, preview_path: `${path}.jpg`, width, height, position });
    }
    must(await db.from("product_images").delete().eq("product_id", product.id).select("id"), "old images");
    must(await db.from("product_images").insert(images).select("id"), "images");
    must(await db.from("product_badges").delete().eq("product_id", product.id).select(), "old badges");
    if (s.badge) {
      must(await db.from("product_badges").insert({ product_id: product.id, badge_id: option("badge", s.badge) }).select(), "badge");
    }
    console.log(`  ${slug}`);
  }

  const page = must(await db.from("pages").select("id").eq("system_key", "cards").single(), "cards page");
  const graded = categoryId("graded");
  const slides = [
    {
      file: "cards", arts: [ART.tide, ART.ember, ART.dusk],
      title_nl: "De kaart die nog mist", title_en: "The card you are missing",
      subtitle_nl: "Losse kaarten en sealed, elke week aangevuld.", subtitle_en: "Singles and sealed, restocked every week.",
      button_nl: "Bekijk alle kaarten", button_en: "View all cards",
      link: { type: "page", id: page.id },
    },
    {
      file: "graded", arts: [ART.volt, ART.rose, ART.moss],
      title_nl: "Gegradeerd en veilig in de slab", title_en: "Graded and safe in the slab",
      subtitle_nl: "PSA, BGS en CGC, met certificaatnummer.", subtitle_en: "PSA, BGS and CGC, with certificate number.",
      button_nl: "Bekijk gegradeerd", button_en: "View graded",
      link: graded ? { type: "category", id: graded } : { type: "none" },
    },
  ];
  must(await db.from("hero_slides").delete().like("image_path", `${PREFIX}/%`).select("id"), "old slides");
  for (const [position, { file, arts, ...values }] of slides.entries()) {
    const image_path = `${PREFIX}/slides/${slugify(file)}.webp`;
    await upload(image_path, await sharp(Buffer.from(slide(arts))).webp({ quality: 84 }).toBuffer(), "image/webp");
    must(await db.from("hero_slides").insert({ ...values, image_path, position }).select("id"), "slide");
  }
  console.log(`Added ${samples.length} sample products and ${slides.length} slides.`);
}

await (process.argv.includes("--remove") ? removeSamples() : addSamples());
