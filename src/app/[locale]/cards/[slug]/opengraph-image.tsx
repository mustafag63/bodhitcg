import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { routing } from "@/i18n/routing";
import { currentPrice, gradeLabel, formOf, nameOf } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { getProduct, getSite } from "@/lib/site-data";
import { contrastRatio, INK, readableTextOn } from "@/lib/theme";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
export const alt = "Product";

const font = readFile(join(process.cwd(), "src/assets/fonts/Archivo-ExpandedExtraBold.ttf"));

/** The preview card that WhatsApp and Instagram show for a shared product link. */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: wanted, slug } = await params;
  const locale = hasLocale(routing.locales, wanted) ? wanted : routing.defaultLocale;
  const [product, { settings, theme }, t] = await Promise.all([
    getProduct(slug), getSite(), getTranslations({ locale, namespace: "Product" }),
  ]);

  // The generator cannot read WebP, so it uses the JPEG made during upload.
  const photo = product?.images[0];
  const price = product && currentPrice(product);
  const name = product?.name ?? settings.site_name;
  const about = product && [product.set && nameOf(product.set, locale), product.number].filter(Boolean).join(" ");
  const state = product?.condition ?? product?.kind;
  const quality = product && (gradeLabel(product, locale) ?? (state && nameOf(state, locale)));
  const label = product && product.status !== "available" ? t(product.status) : null;

  // The whole card, standing in its own shape. Boxes are square, everything else is as tall as a card.
  const height = 550;
  const square = product && ["sealed", "lot"].includes(formOf(product));
  const width = square ? 500 : photo ? Math.min(500, Math.round((height * photo.width) / photo.height)) : 0;

  const card = new ImageResponse(
    <div style={{ display: "flex", alignItems: "center", width: "100%", height: "100%", padding: 40, background: INK, color: "#f6f3fb", fontFamily: "Archivo" }}>
      {photo?.previewPath && (
        // eslint-disable-next-line jsx-a11y/alt-text -- drawn into an image
        <img src={imageUrl(photo.previewPath)} width={width} height={square ? 500 : height} style={{ objectFit: "contain", borderRadius: 18 }} />
      )}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, height, paddingLeft: photo ? 48 : 0, justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: 30, color: contrastRatio(theme.accent, INK) >= 4.5 ? theme.accent : "#f6f3fb" }}>{settings.site_name}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "block", fontSize: name.length > 32 ? 46 : name.length > 16 ? 58 : 72, lineHeight: 1.05, lineClamp: 4 }}>{name}</div>
          {about && <div style={{ display: "flex", marginTop: 16, fontSize: 32, color: "#b3a9c6" }}>{about}</div>}
          {quality && (
            <div style={{ display: "flex", marginTop: 22 }}>
              <div style={{ display: "flex", background: "#f6f3fb", color: INK, fontSize: 34, padding: "8px 18px", borderRadius: 8 }}>{quality}</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex" }}>
          {product && (
            <div style={{ display: "flex", background: theme.accent, color: readableTextOn(theme.accent), fontSize: 44, padding: "12px 24px", borderRadius: 10 }}>
              {label ?? (price == null ? t("priceOnRequest") : formatPrice(price, locale))}
            </div>
          )}
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Archivo", data: await font, weight: 800 }] },
  );

  // WhatsApp skips large previews, and a photo as PNG is easily ten times the size.
  const jpeg = await sharp(await card.arrayBuffer()).jpeg({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "content-type": contentType, "cache-control": "public, max-age=0, s-maxage=600" },
  });
}
