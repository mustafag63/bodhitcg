import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import {
  currentPrice, discountPercent, formOf, freeStock, gradeLabel, isNewIn, nameOf, type Product, productName,
} from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { INK, readableTextOn } from "@/lib/theme";
import { LanguageFlag } from "./language-flag";

const BADGE = "inline-block rounded px-2 py-0.5 text-xs font-bold sm:text-sm";

/** The shine is only for cards that have one in real life, and for slabs. */
export const hasShine = (product: Product) =>
  formOf(product) === "graded" || product.variants.includes("holo") || product.variants.includes("reverse-holo");

export function ProductBadges({ product, isNew }: { product: Product; isNew: boolean }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const discount = discountPercent(product);

  return (
    <>
      {isNew && product.status !== "sold" && <span className={`${BADGE} bg-accent text-on-accent`}>{t("newIn")}</span>}
      {discount && <span className={`${BADGE} bg-snow text-ink`}>-{discount}%</span>}
      {product.badges.map((badge) => (
        <span key={badge.id} className={BADGE} style={{ background: badge.color ?? INK, color: readableTextOn(badge.color ?? INK) }}>
          {nameOf(badge, locale)}
        </span>
      ))}
      {product.status === "available" && product.reserved > 0 && (
        <span className={`${BADGE} border border-edge bg-ink`}>{t("partlyReserved", { count: product.reserved })}</span>
      )}
    </>
  );
}

export function Price({ product, className = "" }: { product: Product; className?: string }) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const price = currentPrice(product);

  if (price === null) return <p className={className}>{t("priceOnRequest")}</p>;
  if (product.salePrice === null || product.price === null) {
    return <p className={className}>{formatPrice(price, locale)}</p>;
  }
  return (
    <p className={className}>
      <span className="sr-only">{t("salePrice")} </span>
      {formatPrice(price, locale)}{" "}
      <span className="sr-only">{t("oldPrice")} </span>
      <s className="text-[0.75em] font-normal text-muted">{formatPrice(product.price, locale)}</s>
    </p>
  );
}

export function ProductCard({
  product,
  imageUrl,
  clock,
  eager = false,
}: {
  product: Product;
  imageUrl: string | null;
  clock: { newInDays: number; now: number };
  eager?: boolean;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const form = formOf(product);
  const sold = product.status === "sold";
  const grade = gradeLabel(product, locale);
  const quality = product.condition ?? product.kind;
  const square = form === "sealed" || form === "lot";

  return (
    <article className="group relative flex flex-col">
      {/* Boxes are lower than cards. Everything stands on the same line, like on a shelf. */}
      <div className="flex aspect-[63/88] items-end">
        <div
          className={`relative w-full overflow-hidden ${square ? "aspect-square rounded-lg bg-panel" : "h-full rounded-[4.5%/3.2%] bg-panel"} ${!sold && hasShine(product) ? "holo" : ""}`}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="(min-width: 1280px) 290px, (min-width: 768px) 33vw, 50vw"
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
              className={`${form === "graded" ? "object-contain" : "object-cover"} ${sold ? "opacity-45 grayscale" : ""}`}
            />
          ) : (
            <span className="grid h-full place-items-center px-4 text-center text-sm text-muted">{t("noPhoto")}</span>
          )}
          {/* Low on the photo: a card has its name at the top, and a slab its label. */}
          <div className="absolute bottom-2 left-2 z-10 flex flex-col items-start gap-1">
            <ProductBadges product={product} isNew={isNewIn(product, clock.newInDays, clock.now)} />
          </div>
          {product.status !== "available" && (
            <p className={`absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 py-1.5 text-center display text-sm uppercase sm:text-xl ${sold ? "bg-snow text-ink" : "bg-accent text-on-accent"}`}>
              {t(product.status)}
            </p>
          )}
        </div>
      </div>
      <div className={`flex flex-1 flex-col pt-3 ${sold ? "text-muted" : ""}`}>
        <h3 className="text-pretty break-words font-bold leading-snug">
          <Link href={`/cards/${product.slug}`} aria-label={productName(product, locale)} className="after:absolute after:inset-0 after:z-20 group-hover:underline">
            {product.name}
          </Link>
        </h3>
        {(product.set || product.number) && (
          <p className="flex flex-wrap gap-x-2 text-sm text-muted">
            {product.set && <span>{nameOf(product.set, locale)}</span>}
            {product.number && <span className="tabular-nums">{product.number}</span>}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {grade ? (
            <span className="rounded bg-snow px-1.5 font-bold text-ink">{grade}</span>
          ) : (
            quality && <span>{nameOf(quality, locale)}</span>
          )}
          {product.language && <LanguageFlag language={product.language} name={nameOf(product.language, locale)} />}
          {product.rarity && <span className="text-muted">{nameOf(product.rarity, locale)}</span>}
        </div>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-2">
          <Price product={product} className="text-lg font-extrabold" />
          {freeStock(product) > 1 && <p className="text-sm text-muted">{t("stock", { count: freeStock(product) })}</p>}
        </div>
      </div>
    </article>
  );
}

export const CARD_GRID = "grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6";

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className={`${CARD_GRID} animate-pulse`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-[63/88] rounded-[4.5%/3.2%] bg-panel" />
          <div className="mt-3 h-5 w-3/4 rounded bg-panel" />
          <div className="mt-2 h-5 w-1/2 rounded bg-panel" />
        </div>
      ))}
    </div>
  );
}
