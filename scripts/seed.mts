// Sample content, so the design can be judged before real jerseys are added.
//   pnpm seed            add or refresh the samples
//   pnpm seed --remove   remove the samples again, and nothing else
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { jerseySlug } from "../src/lib/slug";
import type { Database } from "../src/lib/supabase/types";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
}
const db = createClient<Database>(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const bucket = db.storage.from("jerseys");

/** Everything the seed creates lives under this folder or carries this prefix. */
const PREFIX = "sample";

function must<T>({ data, error }: { data: T; error: { message: string } | null }, what: string) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data as NonNullable<T>;
}

// Artwork: plain shirts in club colors, without crests or sponsors ------------

type Pattern = "plain" | "stripes" | "hoops" | "band";
type Kit = { body: string; sleeve: string; trim: string; pattern?: Pattern; accent?: string };

const OUTLINE =
  "M430 250 L300 310 L130 560 L290 680 L350 600 L350 1230 Q600 1270 850 1230 L850 600 L910 680 L1070 560 L900 310 L770 250 Q600 400 430 250 Z";

function shirtSvg(kit: Kit, side: "front" | "back") {
  const accent = kit.accent ?? kit.trim;
  const pattern = {
    plain: "",
    band: `<rect x="480" y="200" width="240" height="1100" fill="${accent}"/>`,
    stripes: [350, 550, 750]
      .map((x) => `<rect x="${x}" y="200" width="100" height="1100" fill="${accent}"/>`)
      .join(""),
    hoops: [420, 660, 900, 1140]
      .map((y) => `<rect x="350" y="${y}" width="500" height="120" fill="${accent}"/>`)
      .join(""),
  }[kit.pattern ?? "plain"];
  const collar =
    side === "front"
      ? `<path d="M430 250 Q600 400 770 250" fill="none" stroke="${kit.trim}" stroke-width="30"/>`
      : `<path d="M430 250 Q600 320 770 250 Q600 400 430 250 Z" fill="${kit.body}"/><path d="M430 250 Q600 320 770 250" fill="none" stroke="${kit.trim}" stroke-width="30"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
    <defs>
      <clipPath id="shirt"><path d="${OUTLINE}"/></clipPath>
      <linearGradient id="fold" x1="0" x2="1">
        <stop offset="0" stop-opacity=".22"/><stop offset=".3" stop-opacity="0"/>
        <stop offset=".7" stop-opacity="0"/><stop offset="1" stop-opacity=".22"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="1500" fill="#e6e8ec"/>
    <ellipse cx="600" cy="1290" rx="310" ry="26" fill="#0e0f12" opacity=".14"/>
    <g clip-path="url(#shirt)">
      <rect width="1200" height="1500" fill="${kit.body}"/>
      ${pattern}
      <path d="M430 250 L300 310 L100 560 L290 700 L350 600 L350 420 Z" fill="${kit.sleeve}"/>
      <path d="M770 250 L900 310 L1100 560 L910 700 L850 600 L850 420 Z" fill="${kit.sleeve}"/>
      <path d="M130 560 L290 680" stroke="${kit.trim}" stroke-width="44"/>
      <path d="M1070 560 L910 680" stroke="${kit.trim}" stroke-width="44"/>
      <rect x="350" y="250" width="500" height="1050" fill="url(#fold)"/>
      ${collar}
    </g>
    <path d="${OUTLINE}" fill="none" stroke="#0e0f12" stroke-opacity=".18" stroke-width="4"/>
  </svg>`;
}

function slideSvg(kits: Kit[]) {
  const shirts = kits
    .map((kit, i) => {
      const inner = shirtSvg(kit, "front")
        .replace('<rect width="1200" height="1500" fill="#e6e8ec"/>', "")
        .replaceAll('"shirt"', `"shirt${i}"`)
        .replaceAll("#shirt", `#shirt${i}`)
        .replaceAll('"fold"', `"fold${i}"`)
        .replaceAll("#fold", `#fold${i}`)
        .replace('width="1200" height="1500"', `x="${620 + i * 330}" y="20" width="704" height="880"`);
      return inner;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#1b1d23"/>${shirts}</svg>`;
}

async function upload(path: string, body: Buffer, contentType: string) {
  must(await bucket.upload(path, body, { contentType, upsert: true, cacheControl: "31536000" }), path);
}

// Content ---------------------------------------------------------------------

const groups = [
  { slug: "eredivisie", nl: "Eredivisie", en: "Eredivisie", clubs: ["Ajax", "Feyenoord", "PSV"] },
  { slug: "premier-league", nl: "Premier League", en: "Premier League", clubs: ["Arsenal"] },
  { slug: "la-liga", nl: "La Liga", en: "La Liga", clubs: ["FC Barcelona"] },
  { slug: "serie-a", nl: "Serie A", en: "Serie A", clubs: ["AC Milan"] },
  { slug: "bundesliga", nl: "Bundesliga", en: "Bundesliga", clubs: ["Borussia Dortmund"] },
];

type Sample = {
  club: string;
  season: string;
  type: string;
  typeName: string;
  condition: string;
  size: string;
  price: number | null;
  sale?: number;
  status?: "available" | "reserved" | "sold";
  retro?: boolean;
  featured?: boolean;
  player?: [name: string, number: string];
  badge?: string;
  daysAgo: number;
  kit: Kit;
  notes?: [nl: string, en: string];
};

const samples: Sample[] = [
  {
    club: "Ajax", season: "1995-96", type: "home", typeName: "Home", condition: "very-good", size: "l",
    price: 120, retro: true, featured: true, badge: "rare", daysAgo: 2,
    kit: { body: "#ffffff", sleeve: "#ffffff", trim: "#d2122e", pattern: "band" },
    notes: ["Lichte slijtage aan de boord.", "Light wear on the collar."],
  },
  {
    club: "Feyenoord", season: "2024-25", type: "home", typeName: "Home", condition: "new-with-tags", size: "m",
    price: 75, sale: 59, daysAgo: 1,
    kit: { body: "#d2122e", sleeve: "#ffffff", trim: "#0e0f12", pattern: "plain" },
  },
  {
    club: "PSV", season: "2023-24", type: "home", typeName: "Home", condition: "like-new", size: "l",
    price: 55, daysAgo: 4,
    kit: { body: "#ffffff", sleeve: "#d2122e", trim: "#d2122e", pattern: "stripes" },
  },
  {
    club: "Nederland", season: "1988-89", type: "home", typeName: "Home", condition: "good", size: "m",
    price: null, retro: true, featured: true, badge: "rare", daysAgo: 6,
    kit: { body: "#f36c21", sleeve: "#f36c21", trim: "#ffffff" },
    notes: ["Kleine trekdraad op de rug, zie foto 2.", "Small pulled thread on the back, see photo 2."],
  },
  {
    club: "FC Barcelona", season: "2008-09", type: "home", typeName: "Home", condition: "very-good", size: "xl",
    price: 95, status: "reserved", retro: true, player: ["Messi", "10"], daysAgo: 9,
    kit: { body: "#a50044", sleeve: "#004d98", trim: "#edbb00", pattern: "band", accent: "#004d98" },
  },
  {
    club: "AC Milan", season: "2006-07", type: "away", typeName: "Away", condition: "very-good", size: "m",
    price: 110, status: "sold", retro: true, daysAgo: 20,
    kit: { body: "#ffffff", sleeve: "#ffffff", trim: "#c8102e" },
  },
  {
    club: "Arsenal", season: "2005-06", type: "home", typeName: "Home", condition: "good", size: "l",
    price: 85, sale: 70, retro: true, featured: true, daysAgo: 25,
    kit: { body: "#7a1f3d", sleeve: "#7a1f3d", trim: "#c9a227" },
    notes: ["Opdruk heeft kleine barstjes.", "Small cracks in the print."],
  },
  {
    club: "Borussia Dortmund", season: "2024-25", type: "training", typeName: "Training",
    condition: "new-with-tags", size: "s", price: 40, daysAgo: 30,
    kit: { body: "#fde100", sleeve: "#0e0f12", trim: "#0e0f12", pattern: "hoops", accent: "#f2d200" },
  },
];

const sampleSlug = (s: Sample) =>
  `${PREFIX}-${jerseySlug({ club: s.club, season: s.season, type: s.typeName })}`;
const clubSlug = (club: string) => jerseySlug({ club });
const sampleClubSlugs = [...groups.flatMap((g) => g.clubs), "Nederland"].map(clubSlug);

async function removeSamples() {
  // Files first: if this stops halfway, running it again still finds the rows.
  for (const folder of [...samples.map(sampleSlug), "slides"]) {
    const files = must(await bucket.list(`${PREFIX}/${folder}`), "list files");
    if (files.length) {
      must(await bucket.remove(files.map((f) => `${PREFIX}/${folder}/${f.name}`)), "remove files");
    }
  }
  must(await db.from("jerseys").delete().in("slug", samples.map(sampleSlug)).select("id"), "jerseys");
  must(await db.from("hero_slides").delete().like("image_path", `${PREFIX}/%`).select("id"), "slides");

  // Sample clubs and leagues go too, unless real jerseys or other clubs use them by now.
  const inUse = new Set(
    must(await db.from("jerseys").select("club_id"), "clubs in use").map((j) => j.club_id),
  );
  const linked = new Set(
    must(await db.from("jersey_categories").select("category_id"), "links").map((l) => l.category_id),
  );
  const free = (id: string) => !inUse.has(id) && !linked.has(id);
  const clubs = must(await db.from("categories").select("id").in("slug", sampleClubSlugs), "clubs");
  must(
    await db.from("categories").delete().in("id", clubs.map((c) => c.id).filter(free)).select("id"),
    "remove clubs",
  );
  const leagues = must(
    await db.from("categories").select("id").in("slug", groups.map((g) => g.slug)),
    "leagues",
  );
  const parents = new Set(
    must(await db.from("categories").select("parent_id"), "parents").map((c) => c.parent_id),
  );
  must(
    await db
      .from("categories")
      .delete()
      .in("id", leagues.map((l) => l.id).filter((id) => free(id) && !parents.has(id)))
      .select("id"),
    "remove leagues",
  );
  console.log("Samples removed.");
}

async function categoryId(slug: string, values: { name_nl: string; name_en: string; parent_id?: string; position: number }) {
  // Existing categories are left as they are: the owner may have edited them.
  const found = must(await db.from("categories").select("id").eq("slug", slug), slug);
  if (found[0]) return found[0].id;
  return must(await db.from("categories").insert({ slug, ...values }).select("id").single(), slug).id;
}

async function addSamples() {
  const clubs = new Map<string, string>();
  for (const [i, group] of groups.entries()) {
    const parent = await categoryId(group.slug, { name_nl: group.nl, name_en: group.en, position: 10 + i });
    for (const [n, club] of group.clubs.entries()) {
      clubs.set(club, await categoryId(clubSlug(club), { name_nl: club, name_en: club, parent_id: parent, position: n }));
    }
  }
  const national = must(
    await db.from("categories").select("id").eq("slug", "national-teams").maybeSingle(),
    "national-teams category",
  );
  clubs.set(
    "Nederland",
    await categoryId(clubSlug("Nederland"), {
      name_nl: "Nederland", name_en: "Netherlands", parent_id: national?.id, position: 0,
    }),
  );

  const options = must(await db.from("list_options").select("id, list, slug"), "lists");
  const option = (list: string, slug: string) => {
    const match = options.find((o) => o.list === list && o.slug === slug);
    if (!match) throw new Error(`The list "${list}" has no "${slug}"`);
    return match.id;
  };

  for (const s of samples) {
    const slug = sampleSlug(s);
    const jersey = must(
      await db
        .from("jerseys")
        .upsert(
          {
            slug,
            club_id: clubs.get(s.club)!,
            type_id: option("type", s.type),
            season_id: option("season", s.season),
            condition_id: option("condition", s.condition),
            size_id: option("size", s.size),
            is_retro: s.retro ?? false,
            price_eur: s.price,
            sale_price_eur: s.sale ?? null,
            status: s.status ?? "available",
            featured: s.featured ?? false,
            player_name: s.player?.[0] ?? null,
            player_number: s.player?.[1] ?? null,
            condition_notes_nl: s.notes?.[0] ?? "",
            condition_notes_en: s.notes?.[1] ?? "",
            description_nl: "Dit is een voorbeeldshirt. Vervang het in de admin door een echt shirt.",
            description_en: "This is a sample jersey. Replace it with a real one in the admin.",
            created_at: new Date(Date.now() - s.daysAgo * 86_400_000).toISOString(),
            deleted_at: null,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      slug,
    );

    const images = [];
    for (const [position, side] of (["front", "back"] as const).entries()) {
      const art = sharp(Buffer.from(shirtSvg(s.kit, side)));
      const path = `${PREFIX}/${slug}/${side}`;
      await upload(`${path}.webp`, await art.clone().webp({ quality: 82 }).toBuffer(), "image/webp");
      await upload(`${path}.jpg`, await art.clone().resize(800).jpeg({ quality: 78 }).toBuffer(), "image/jpeg");
      images.push({
        jersey_id: jersey.id, storage_path: `${path}.webp`, preview_path: `${path}.jpg`,
        width: 1200, height: 1500, position,
      });
    }
    must(await db.from("jersey_images").delete().eq("jersey_id", jersey.id).select("id"), "old images");
    must(await db.from("jersey_images").insert(images).select("id"), "images");

    const links = { jersey_id: jersey.id };
    must(await db.from("jersey_badges").delete().eq("jersey_id", jersey.id).select(), "old badges");
    if (s.badge) {
      must(await db.from("jersey_badges").insert({ ...links, badge_id: option("badge", s.badge) }).select(), "badge");
    }
    console.log(`  ${slug}`);
  }

  const jerseysPage = must(
    await db.from("pages").select("id").eq("system_key", "jerseys").single(),
    "jerseys page",
  );
  const retro = must(await db.from("categories").select("id").eq("slug", "retro").maybeSingle(), "retro");
  const slides = [
    {
      file: "new", kits: [samples[1].kit, samples[7].kit],
      title_nl: "Vers van de plank", title_en: "Fresh off the rack",
      subtitle_nl: "Nieuwe shirts, elke week aangevuld.", subtitle_en: "New jerseys, added every week.",
      button_nl: "Bekijk alle shirts", button_en: "View all jerseys",
      link: { type: "page", id: jerseysPage.id },
    },
    {
      file: "retro", kits: [samples[6].kit, samples[3].kit],
      title_nl: "Shirts met een verleden", title_en: "Jerseys with a past",
      subtitle_nl: "Retro uit de jaren 80, 90 en 00.", subtitle_en: "Retro from the 80s, 90s and 00s.",
      button_nl: "Bekijk retro", button_en: "View retro",
      link: retro ? { type: "category", id: retro.id } : { type: "none" },
    },
  ];
  must(await db.from("hero_slides").delete().like("image_path", `${PREFIX}/%`).select("id"), "old slides");
  for (const [position, { file, kits, ...slide }] of slides.entries()) {
    const image_path = `${PREFIX}/slides/${file}.webp`;
    await upload(image_path, await sharp(Buffer.from(slideSvg(kits))).webp({ quality: 82 }).toBuffer(), "image/webp");
    must(await db.from("hero_slides").insert({ ...slide, image_path, position }).select("id"), "slide");
  }
  console.log(`Added ${samples.length} sample jerseys and ${slides.length} slides.`);
}

await (process.argv.includes("--remove") ? removeSamples() : addSamples());
