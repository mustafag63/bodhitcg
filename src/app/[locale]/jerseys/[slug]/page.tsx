import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/public/gallery";
import { InstagramButton } from "@/components/public/instagram-button";
import { JerseyBadges, Price } from "@/components/public/jersey-card";
import { Link } from "@/i18n/navigation";
import { currentPrice, isNewIn, jerseyName, nameOf } from "@/lib/catalog";
import { fillTemplate, instagramUrl, whatsappUrl } from "@/lib/contact";
import { formatPrice, localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { getJersey, getJerseys, getNow, getSite } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";

// The first visitor waits for the finished page, so WhatsApp always gets a full preview
// and a missing jersey is a real 404. Everyone after that gets it from the cache.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  const jerseys = await getJerseys();
  // At least one is required, also when the shop is still empty.
  return jerseys.length ? jerseys.slice(0, 50).map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/jerseys/[slug]">): Promise<Metadata> {
  const [{ slug }, locale, t] = await Promise.all([params, getLocale(), getTranslations("Jersey")]);
  const jersey = await getJersey(slug);
  if (!jersey) return {};

  const title = jerseyName(jersey, locale);
  const price = currentPrice(jersey);
  const description = [
    jersey.status === "available" ? null : t(jersey.status),
    price === null ? t("priceOnRequest") : formatPrice(price, locale),
    jersey.size && t("sizeValue", { size: nameOf(jersey.size, locale) }),
    jersey.condition && nameOf(jersey.condition, locale),
  ]
    .filter(Boolean)
    .join(", ");
  const url = `${siteUrl()}/${locale}/jerseys/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: locale === "nl" ? "nl_NL" : "en_GB" },
    twitter: { card: "summary_large_image" },
  };
}

const BUTTON = "flex min-h-14 w-full items-center justify-center px-6 text-center text-lg font-bold";

export default async function JerseyPage({ params }: PageProps<"/[locale]/jerseys/[slug]">) {
  const [{ slug }, locale, t, { settings }, now] = await Promise.all([
    params, getLocale(), getTranslations("Jersey"), getSite(), getNow(),
  ]);
  const jersey = await getJersey(slug);
  if (!jersey) notFound();

  const name = jerseyName(jersey, locale);
  const rest = [jersey.season, jersey.type].flatMap((part) => (part ? [nameOf(part, locale)] : [])).join(" ");
  const sold = jersey.status === "sold";
  const notes = localized(locale, jersey.notes.nl, jersey.notes.en);
  const description = localized(locale, jersey.description.nl, jersey.description.en);

  const message = fillTemplate(
    localized(locale, settings.message_template_nl, settings.message_template_en) || "{jersey}\n{url}",
    { jersey: name, url: `${siteUrl()}/${locale}/jerseys/${slug}` },
  );
  const whatsapp = whatsappUrl(settings.whatsapp_number, message);
  const instagram = instagramUrl(settings.instagram_handle);

  const details = [
    [t("club"), nameOf(jersey.club, locale)],
    [t("season"), jersey.season && nameOf(jersey.season, locale)],
    [t("type"), jersey.type && nameOf(jersey.type, locale)],
    [t("size"), jersey.size && nameOf(jersey.size, locale)],
    [t("condition"), jersey.condition && nameOf(jersey.condition, locale)],
    [t("printing"), [jersey.playerName, jersey.playerNumber].filter(Boolean).join(" ")],
  ].filter((row): row is [string, string] => !!row[1]);

  return (
    <article className="mx-auto w-full max-w-7xl pb-16 lg:px-6 lg:pt-4">
      <Link href="/jerseys" className="inline-flex min-h-12 items-center px-4 font-semibold underline-offset-4 hover:underline lg:px-0">
        {t("backToAll")}
      </Link>
      <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
        <Gallery
          name={name}
          dimmed={sold}
          photos={jersey.images.map((i) => ({ url: imageUrl(i.path), width: i.width, height: i.height }))}
        >
          <div className="pointer-events-none absolute left-0 top-0 flex flex-col items-start">
            <JerseyBadges jersey={jersey} isNew={isNewIn(jersey, settings.new_in_days, now)} />
          </div>
        </Gallery>

        <div className="px-4 pt-6 lg:sticky lg:top-20 lg:px-0 lg:pt-0">
          {jersey.status !== "available" && (
            <p className={`mb-4 inline-block px-3 py-1 font-display text-3xl leading-none ${sold ? "bg-ink text-paper" : "bg-accent text-on-accent"}`}>
              {t(jersey.status)}
            </p>
          )}
          <h1 className="break-words font-display text-6xl leading-[0.9] sm:text-7xl">
            {nameOf(jersey.club, locale)}
            {rest && <span className="block text-[0.6em] leading-none">{rest}</span>}
          </h1>
          <div className="mt-5 flex items-end justify-between gap-4">
            <Price jersey={jersey} className="font-display text-5xl leading-none" />
            {jersey.size && (
              <p className="grid min-w-16 place-items-center border border-dashed border-steel px-3 py-2">
                <span className="text-xs text-steel">{t("size")}</span>
                <span className="font-display text-4xl leading-none">{nameOf(jersey.size, locale)}</span>
              </p>
            )}
          </div>

          {jersey.status !== "available" && <p className="mt-5 text-steel">{t(sold ? "soldNote" : "reservedNote")}</p>}
          {(whatsapp || instagram) && (
            <div className="mt-6 grid gap-3">
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener" className={`${BUTTON} bg-accent text-on-accent hover:brightness-95`}>
                  {t("askWhatsApp")}
                </a>
              )}
              {instagram && (
                <InstagramButton href={instagram} message={message} className={`${BUTTON} bg-ink text-paper hover:bg-ink/85`} />
              )}
            </div>
          )}

          {notes && (
            <section className="mt-8">
              <h2 className="font-display text-3xl">{t("conditionNotes")}</h2>
              <p className="mt-1 max-w-prose whitespace-pre-line">{notes}</p>
            </section>
          )}
          <section className="mt-8">
            <h2 className="font-display text-3xl">{t("details")}</h2>
            <dl className="mt-1 divide-y divide-ink/15">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 py-2.5">
                  <dt className="text-steel">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {description && (
            <section className="mt-8">
              <h2 className="font-display text-3xl">{t("description")}</h2>
              <p className="mt-1 max-w-prose whitespace-pre-line">{description}</p>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
