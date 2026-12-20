import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { BarProduct, EditLink } from "@/components/public/editor";
import { Gallery } from "@/components/public/gallery";
import { InstagramButton } from "@/components/public/instagram-button";
import { LanguageFlag } from "@/components/public/language-flag";
import { Price, ProductBadges } from "@/components/public/product-card";
import { Link } from "@/i18n/navigation";
import { currentPrice, formOf, freeStock, gradeLabel, isNewIn, nameOf, productName } from "@/lib/catalog";
import { fillTemplate, instagramUrl, whatsappUrl } from "@/lib/contact";
import { formatPrice, localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { categoryHref } from "@/lib/links";
import { shareMeta } from "@/lib/share-meta";
import { getNow, getProduct, getProducts, getSite } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";

// The first visitor waits for the finished page, so WhatsApp always gets a full preview
// and a missing product is a real 404. Everyone after that gets it from the cache.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  const products = await getProducts();
  // At least one is required, also when nothing is online yet.
  return products.length ? products.slice(0, 50).map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/cards/[slug]">): Promise<Metadata> {
  const [{ slug }, locale, t] = await Promise.all([params, getLocale(), getTranslations("Product")]);
  const product = await getProduct(slug);
  if (!product) return {};

  const title = productName(product, locale);
  const price = currentPrice(product);
  const about = product.condition ?? product.kind;
  const description = [
    product.status === "available" ? null : t(product.status),
    price === null ? t("priceOnRequest") : formatPrice(price, locale),
    gradeLabel(product, locale) ?? (about && nameOf(about, locale)),
    product.language && nameOf(product.language, locale),
  ]
    .filter(Boolean)
    .join(", ");
  // The picture comes from opengraph-image.tsx next to this file.
  return shareMeta({ title, description, path: `/cards/${slug}`, page: "own" });
}

const BUTTON = "flex min-h-14 w-full items-center justify-center rounded-lg px-6 text-center text-lg font-bold";

export default async function ProductPage({ params }: PageProps<"/[locale]/cards/[slug]">) {
  const [{ slug }, locale, t, { settings }, now] = await Promise.all([
    params, getLocale(), getTranslations("Product"), getSite(), getNow(),
  ]);
  const product = await getProduct(slug);
  if (!product) notFound();

  const name = productName(product, locale);
  const sold = product.status === "sold";
  const grade = gradeLabel(product, locale);
  const notes = localized(locale, product.notes.nl, product.notes.en);
  const description = localized(locale, product.description.nl, product.description.en);

  const message = fillTemplate(
    localized(locale, settings.message_template_nl, settings.message_template_en) || "{product}\n{url}",
    { product: name, url: `${siteUrl()}/${locale}/cards/${slug}` },
  );
  const whatsapp = whatsappUrl(settings.whatsapp_number, message);
  const instagram = instagramUrl(settings.instagram_handle);

  const details = [
    ["type", nameOf(product.type, locale)],
    ["kind", product.kind && nameOf(product.kind, locale)],
    ["number", product.number],
    ["rarity", product.rarity && nameOf(product.rarity, locale)],
    ["variant", product.variants.map((v) => t(v)).join(", ")],
    ["language", product.language && <LanguageFlag language={product.language} name={nameOf(product.language, locale)} />],
    ["condition", formOf(product) === "sealed" ? t("sealed") : product.condition && nameOf(product.condition, locale)],
    ["grader", product.grader && nameOf(product.grader, locale)],
    ["grade", product.grade],
    ["certNumber", product.certNumber],
    ["inStock", sold ? null : freeStock(product) || null],
  ] as const;

  return (
    <article className="mx-auto w-full max-w-7xl pb-16 lg:px-6 lg:pt-4">
      <Link href="/cards" className="inline-flex min-h-12 items-center px-4 font-semibold underline-offset-4 hover:underline lg:px-0">
        {t("backToAll")}
      </Link>
      <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <Gallery
          name={name}
          dimmed={sold}
          photos={product.images.map((i) => ({ url: imageUrl(i.path), width: i.width, height: i.height }))}
        >
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col items-start gap-1">
            <ProductBadges product={product} isNew={isNewIn(product, settings.new_in_days, now)} />
          </div>
        </Gallery>

        <div className="px-4 pt-6 lg:px-0 lg:pt-0">
          {product.status !== "available" && (
            <p className={`mb-4 inline-block rounded px-3 py-1.5 display text-xl uppercase ${sold ? "bg-snow text-ink" : "bg-accent text-on-accent"}`}>
              {t(product.status)}
            </p>
          )}
          <BarProduct id={product.id} />
          <EditLink href={`/admin/products/${product.id}`} label="Edit product" className="mb-4 flex w-fit" />
          <h1 className="text-balance break-words display text-3xl sm:text-5xl">{product.name}</h1>
          {(product.set || product.number) && (
            <p className="mt-2 flex flex-wrap gap-x-3 text-lg text-muted">
              {product.set && (
                <Link href={categoryHref(product.set)} className="underline decoration-edge underline-offset-4 hover:text-snow">
                  {nameOf(product.set, locale)}
                </Link>
              )}
              {product.number && <span className="tabular-nums">{product.number}</span>}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <Price product={product} className="display text-3xl" />
            {grade && <p className="rounded-lg bg-snow px-4 py-2 display text-2xl text-ink">{grade}</p>}
          </div>

          {product.status !== "available" && <p className="mt-5 text-muted">{t(sold ? "soldNote" : "reservedNote")}</p>}
          {(whatsapp || instagram) && (
            <div className="mt-6 grid gap-3">
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener" className={`${BUTTON} bg-accent text-on-accent hover:brightness-95`}>
                  {t("askWhatsApp")}
                </a>
              )}
              {instagram && (
                <InstagramButton href={instagram} message={message} className={`${BUTTON} bg-snow text-ink hover:bg-snow/90`} />
              )}
            </div>
          )}

          {notes && (
            <section className="mt-8">
              <h2 className="display text-xl">{t("conditionNotes")}</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line">{notes}</p>
            </section>
          )}
          <section className="mt-8">
            <h2 className="display text-xl">{t("details")}</h2>
            <dl className="mt-2 divide-y divide-line">
              {details.map(
                ([key, value]) =>
                  value && (
                    <div key={key} className="flex justify-between gap-6 py-2.5">
                      <dt className="text-muted">{t(key)}</dt>
                      <dd className="text-right font-semibold">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          </section>
          {description && (
            <section className="mt-8">
              <h2 className="display text-xl">{t("description")}</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line">{description}</p>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
