import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { routing } from "@/i18n/routing";
import { currentPrice, jerseyName, nameOf } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { getJersey, getSite } from "@/lib/site-data";
import { INK, readableTextOn } from "@/lib/theme";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
export const alt = "Jersey";

const font = readFile(join(process.cwd(), "src/assets/fonts/BebasNeue-Regular.ttf"));

/** The preview card that WhatsApp and Instagram show for a shared jersey link. */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: wanted, slug } = await params;
  const locale = hasLocale(routing.locales, wanted) ? wanted : routing.defaultLocale;
  const [jersey, { settings, theme }, t] = await Promise.all([
    getJersey(slug), getSite(), getTranslations({ locale, namespace: "Jersey" }),
  ]);

  // The generator cannot read WebP, so it uses the JPEG made during upload.
  const photo = jersey?.images[0]?.previewPath;
  const price = jersey && currentPrice(jersey);
  const name = jersey ? jerseyName(jersey, locale) : settings.site_name;
  const label = jersey && jersey.status !== "available" ? t(jersey.status) : null;
  const onAccent = readableTextOn(theme.accent);

  const card = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: INK, color: "#fff", fontFamily: "Bebas" }}>
      {photo && (
        // eslint-disable-next-line jsx-a11y/alt-text -- drawn into an image
        <img src={imageUrl(photo)} width={504} height={630} style={{ objectFit: "cover" }} />
      )}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 48, justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: 40, color: theme.accent }}>{settings.site_name}</div>
        <div style={{ display: "flex", fontSize: name.length > 32 ? 76 : 100, lineHeight: 0.95 }}>{name}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {jersey && (
            <div style={{ display: "flex", background: theme.accent, color: onAccent, fontSize: 60, padding: "8px 24px 0" }}>
              {label ?? (price === null ? t("priceOnRequest") : formatPrice(price, locale))}
            </div>
          )}
          {jersey?.size && <div style={{ display: "flex", fontSize: 48 }}>{t("sizeValue", { size: nameOf(jersey.size, locale) })}</div>}
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Bebas", data: await font, weight: 400 }] },
  );

  // WhatsApp skips large previews, and a photo as PNG is easily ten times the size.
  const jpeg = await sharp(await card.arrayBuffer()).jpeg({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "content-type": contentType, "cache-control": "public, max-age=0, s-maxage=600" },
  });
}
