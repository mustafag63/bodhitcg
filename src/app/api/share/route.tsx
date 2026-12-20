import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasLocale } from "next-intl";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { routing } from "@/i18n/routing";
import { localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { getSite } from "@/lib/site-data";
import { contrastRatio, INK } from "@/lib/theme";

const size = { width: 1200, height: 630 };
const font = readFile(join(process.cwd(), "src/assets/fonts/Archivo-ExpandedExtraBold.ttf"));

/** The preview picture for the homepage, the overview and the owner's pages. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const wanted = query.get("locale");
  const locale = hasLocale(routing.locales, wanted) ? wanted : routing.defaultLocale;
  const { settings, theme, pages } = await getSite();
  const page = pages.find((p) => p.slug === query.get("page"));

  const picture = page?.og_image_path ?? settings.default_og_image_path;
  let image: Buffer | undefined;
  if (picture) {
    const file = await fetch(imageUrl(picture));
    if (file.ok) image = Buffer.from(await file.arrayBuffer());
  }
  if (!image) {
    const title = page && page.systemKey !== "home" ? localized(locale, page.title_nl, page.title_en) : null;
    const accent = contrastRatio(theme.accent, INK) >= 4.5 ? theme.accent : "#f6f3fb";
    const drawn = new ImageResponse(
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", width: "100%", height: "100%", padding: 72, background: INK, color: "#f6f3fb", fontFamily: "Archivo" }}>
        {/* Two blank cards, the same as in the browser icon. */}
        <div style={{ position: "absolute", right: 260, top: -60, width: 300, height: 419, borderRadius: 20, background: "#3d3357", transform: "rotate(-12deg)" }} />
        <div style={{ position: "absolute", right: 90, top: -30, width: 300, height: 419, borderRadius: 20, background: theme.accent, transform: "rotate(8deg)" }} />
        {title && <div style={{ display: "flex", fontSize: 40, color: accent, marginBottom: 12 }}>{settings.site_name}</div>}
        <div style={{ display: "block", fontSize: 84, lineHeight: 1.05, lineClamp: 3 }}>{title ?? settings.site_name}</div>
      </div>,
      { ...size, fonts: [{ name: "Archivo", data: await font, weight: 800 }] },
    );
    image = Buffer.from(await drawn.arrayBuffer());
  }

  // Some apps skip WebP and large files, so it always becomes a small JPEG.
  const jpeg = await sharp(image).resize({ ...size, fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=0, s-maxage=600" },
  });
}
