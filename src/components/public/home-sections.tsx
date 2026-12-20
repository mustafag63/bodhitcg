import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { isNewIn, matchesCategory, nameOf, type Product } from "@/lib/catalog";
import { instagramUrl, whatsappUrl } from "@/lib/contact";
import { localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { categoryHref, type ResolvedLink, resolveLink } from "@/lib/links";
import { getHome, getNow, getProducts, getSite } from "@/lib/site-data";
import { EditLink } from "./edit-link";
import { ProductCard } from "./product-card";
import { localizedText, RichText } from "./rich-text";
import { Slides } from "./slides";
import { SmartLink } from "./smart-link";

type Home = Awaited<ReturnType<typeof getHome>>;
type Section = Home["sections"][number];
type ButtonData = { label: string; link: ResolvedLink } | null;

const WIDE = "mx-auto w-full max-w-7xl px-4 sm:px-6";
const PRIMARY = "inline-flex min-h-13 items-center rounded-lg bg-accent px-7 text-lg font-bold text-on-accent hover:brightness-95";
const SECONDARY = "inline-flex min-h-13 items-center rounded-lg border-2 border-edge px-7 text-lg font-bold hover:bg-panel";

/** A button needs both a text and somewhere to go. */
async function buttonOf(row: { button_nl: string; button_en: string; link: unknown }): Promise<ButtonData> {
  const [locale, site] = await Promise.all([getLocale(), getSite()]);
  const label = localized(locale, row.button_nl, row.button_en);
  const link = resolveLink(row.link, site);
  return label && link ? { label, link } : null;
}

export async function HomeSections() {
  const { sections, slides } = await getHome();
  return sections.map((section, i) => (
    <div key={section.id} className="relative">
      <HomeSection section={section} slides={slides} first={i === 0} />
      {/* A section without content draws nothing. Then this is the first thing here, and it hides too. */}
      <EditLink
        href={section.type === "hero" ? "/admin/homepage" : `/admin/homepage/sections/${section.id}`}
        label={section.type === "hero" ? "Edit slides" : "Edit section"}
        className="absolute left-4 top-0.5 z-10 first:hidden sm:left-6"
      />
    </div>
  ));
}

function HomeSection({ section, slides, first }: { section: Section; slides: Home["slides"]; first: boolean }) {
  switch (section.type) {
    case "hero":
      return <Hero slides={slides} first={first} />;
    case "new_in":
    case "featured":
      return <ProductShelf section={section} first={first} />;
    case "category_tiles":
      return <CategoryTiles section={section} />;
    case "contact":
      return <Contact section={section} />;
    default:
      return <TextSection section={section} />;
  }
}

async function Hero({ slides, first }: { slides: Home["slides"]; first: boolean }) {
  const locale = await getLocale();
  const ready = (
    await Promise.all(slides.map(async (slide) => ({ slide, button: await buttonOf(slide) })))
  ).filter(({ slide, button }) => slide.image_path || slide.title_nl || button);
  if (!ready.length) return null;

  return (
    <Slides>
      {ready.map(({ slide, button }, i) => {
        const title = localized(locale, slide.title_nl, slide.title_en);
        const subtitle = localized(locale, slide.subtitle_nl, slide.subtitle_en);
        const text = title || subtitle || button;
        return (
          <div key={slide.id} className="relative flex h-full flex-col lg:min-h-[min(36rem,calc(100dvh-9rem))] lg:flex-row lg:items-center">
            {slide.image_path && (
              <div className="relative aspect-[4/3] w-full sm:aspect-[2/1] lg:absolute lg:inset-0 lg:aspect-auto">
                <Image
                  src={imageUrl(slide.image_path)}
                  alt=""
                  fill
                  sizes="100vw"
                  loading={first && i === 0 ? "eager" : "lazy"}
                  fetchPriority={first && i === 0 ? "high" : "auto"}
                  className="object-cover object-[78%_50%]"
                />
                {text && <div className="absolute inset-0 hidden bg-linear-to-r from-ink via-ink/70 via-40% to-transparent to-70% lg:block" />}
              </div>
            )}
            {text && (
              <div className={`${WIDE} relative py-8 sm:py-10`}>
                {title && <h2 className="display max-w-[14ch] text-balance break-words text-4xl sm:text-6xl">{title}</h2>}
                {subtitle && <p className="mt-4 max-w-[36ch] text-lg text-muted lg:text-xl lg:text-snow">{subtitle}</p>}
                {button && <div className="mt-7"><SmartLink link={button.link} className={PRIMARY}>{button.label}</SmartLink></div>}
              </div>
            )}
          </div>
        );
      })}
    </Slides>
  );
}

function SectionHead({ title, button }: { title: string; button: ButtonData }) {
  return (
    <div className={`${WIDE} mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2`}>
      {title && <h2 className="display text-balance text-2xl sm:text-4xl">{title}</h2>}
      {button && (
        <SmartLink link={button.link} className="inline-flex min-h-11 items-center font-bold underline decoration-accent-on-ink decoration-2 underline-offset-8">
          {button.label}
        </SmartLink>
      )}
    </div>
  );
}

/** A row to swipe through on a phone, and a full row on a computer. */
async function ProductShelf({ section, first }: { section: Section; first: boolean }) {
  const [locale, products, now, { settings }, button] = await Promise.all([
    getLocale(), getProducts(), getNow(), getSite(), buttonOf(section),
  ]);
  const clock = { newInDays: settings.new_in_days, now };
  const shown = products
    .filter((p) => p.status !== "sold" && (section.type === "featured" ? p.featured : isNewIn(p, clock.newInDays, now)))
    .slice(0, 8);
  if (!shown.length) return null;
  // A "new in" badge on every card says nothing below a "new in" title.
  const cardClock = section.type === "new_in" ? { ...clock, newInDays: -1 } : clock;

  return (
    <section className="py-10 sm:py-14">
      <SectionHead title={localized(locale, section.title_nl, section.title_en)} button={button} />
      <ul className="mx-auto flex max-w-7xl snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:scroll-px-6 sm:px-6 lg:grid lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10 lg:overflow-visible">
        {shown.map((product, i) => (
          <li key={product.id} className="grid w-[40vw] max-w-64 shrink-0 snap-start lg:w-auto lg:max-w-none">
            <ProductCard product={product} clock={cardClock} eager={first && i < 2} imageUrl={product.images[0] ? imageUrl(product.images[0].path) : null} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function CategoryTiles({ section }: { section: Section }) {
  const [locale, { categories, settings }, products, now] = await Promise.all([getLocale(), getSite(), getProducts(), getNow()]);
  const clock = { newInDays: settings.new_in_days, now };
  // Without a picture of its own, a tile shows the newest product inside it.
  const coverOf = (inside: Product[]) =>
    inside.find((p) => p.status !== "sold" && p.images.length)?.images[0].path ?? null;
  const tiles = categories
    .filter((c) => c.showOnHome)
    .map((category) => ({ category, inside: products.filter((p) => matchesCategory(p, category, clock)) }))
    .filter(({ inside }) => inside.length > 0);
  if (!tiles.length) return null;

  return (
    <section className="border-y border-line bg-panel py-10 sm:py-14">
      <SectionHead title={localized(locale, section.title_nl, section.title_en)} button={null} />
      <ul className={`${WIDE} grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4`}>
        {tiles.map(({ category, inside }) => {
          const cover = coverOf(inside);
          return (
            <li key={category.id}>
              <Link href={categoryHref(category)} className="group relative flex aspect-square flex-col overflow-hidden rounded-xl bg-ink p-4 sm:p-5">
                {category.imagePath ? (
                  <>
                    <Image src={imageUrl(category.imagePath)} alt="" fill sizes="(min-width: 1024px) 300px, 50vw" className="object-cover" />
                    <span className="absolute inset-x-0 top-0 h-2/3 bg-linear-to-b from-ink/90 to-transparent" />
                  </>
                ) : (
                  cover && (
                    <span className="absolute inset-x-0 bottom-0 top-[34%]">
                      <span className="absolute left-[24%] h-[130%] w-[58%] rotate-6 transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-3">
                        <Image src={imageUrl(cover)} alt="" fill sizes="(min-width: 1024px) 180px, 30vw" className="rounded-md object-cover object-top" />
                      </span>
                    </span>
                  )
                )}
                <span className="display relative text-base break-words group-hover:underline sm:text-xl">{nameOf(category, locale)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function TextSection({ section }: { section: Section }) {
  const [locale, button] = await Promise.all([getLocale(), buttonOf(section)]);
  const title = localized(locale, section.title_nl, section.title_en);
  const text = localizedText(locale, section.body_nl, section.body_en);
  const image = section.type === "text_image" ? section.image_path : null;
  if (!text && !image) return null;

  return (
    <section className="py-12 sm:py-16">
      <div className={`${WIDE} grid gap-8 ${image ? "lg:grid-cols-2 lg:items-center lg:gap-14" : "lg:grid-cols-[1fr_2fr]"}`}>
        {image && (
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-panel">
            <Image src={imageUrl(image)} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
          </div>
        )}
        {!image && title && <h2 className="display text-balance text-2xl sm:text-4xl">{title}</h2>}
        <div>
          {image && title && <h2 className="display mb-4 text-balance text-2xl sm:text-4xl">{title}</h2>}
          <RichText value={text} />
          {button && <div className="mt-7"><SmartLink link={button.link} className={SECONDARY}>{button.label}</SmartLink></div>}
        </div>
      </div>
    </section>
  );
}

async function Contact({ section }: { section: Section }) {
  const [locale, t, { settings }] = await Promise.all([getLocale(), getTranslations("Home"), getSite()]);
  const whatsapp = whatsappUrl(settings.whatsapp_number, "")?.replace("?text=", "");
  const instagram = instagramUrl(settings.instagram_handle);
  if (!whatsapp && !instagram && !settings.email) return null;

  const title = localized(locale, section.title_nl, section.title_en);
  return (
    <section className="border-t border-line bg-panel py-12 sm:py-16">
      <div className={WIDE}>
        {title && <h2 className="display max-w-[22ch] text-balance text-2xl sm:text-4xl">{title}</h2>}
        <RichText value={localizedText(locale, section.body_nl, section.body_en)} className="mt-4" />
        <div className="mt-7 flex flex-wrap gap-3">
          {whatsapp && <a href={whatsapp} target="_blank" rel="noopener" className={PRIMARY}>{t("whatsapp")}</a>}
          {instagram && <a href={instagram} target="_blank" rel="noopener" className={whatsapp ? SECONDARY : PRIMARY}>{t("instagram")}</a>}
          {settings.email && <a href={`mailto:${settings.email}`} className={`${SECONDARY} break-all`}>{settings.email}</a>}
        </div>
      </div>
    </section>
  );
}
