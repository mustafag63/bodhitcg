import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { currentPrice, discountPercent, isNewIn, type Jersey, jerseyName, nameOf } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { readableTextOn } from "@/lib/theme";

const BADGE = "inline-block px-2 py-0.5 font-display text-lg leading-tight";

export function JerseyBadges({ jersey, isNew }: { jersey: Jersey; isNew: boolean }) {
  const t = useTranslations("Jersey");
  const locale = useLocale();
  const discount = discountPercent(jersey);

  return (
    <>
      {isNew && jersey.status !== "sold" && <span className={`${BADGE} bg-accent text-on-accent`}>{t("newIn")}</span>}
      {discount && <span className={`${BADGE} bg-ink text-paper`}>-{discount}%</span>}
      {jersey.isRetro && <span className={`${BADGE} bg-paper text-ink`}>{t("retro")}</span>}
      {jersey.badges.map((badge) => (
        <span
          key={badge.id}
          className={BADGE}
          style={{ background: badge.color ?? "#0e0f12", color: readableTextOn(badge.color ?? "#0e0f12") }}
        >
          {nameOf(badge, locale)}
        </span>
      ))}
    </>
  );
}

export function Price({ jersey, className = "" }: { jersey: Jersey; className?: string }) {
  const t = useTranslations("Jersey");
  const locale = useLocale();
  const price = currentPrice(jersey);

  if (price === null) return <p className={className}>{t("priceOnRequest")}</p>;
  if (jersey.salePrice === null || jersey.price === null) {
    return <p className={className}>{formatPrice(price, locale)}</p>;
  }
  return (
    <p className={className}>
      <span className="sr-only">{t("salePrice")} </span>
      {formatPrice(price, locale)}{" "}
      <span className="sr-only">{t("oldPrice")} </span>
      <s className="text-[0.75em] text-steel">{formatPrice(jersey.price, locale)}</s>
    </p>
  );
}

export function JerseyCard({
  jersey,
  imageUrl,
  clock,
  eager = false,
}: {
  jersey: Jersey;
  imageUrl: string | null;
  clock: { newInDays: number; now: number };
  eager?: boolean;
}) {
  const t = useTranslations("Jersey");
  const locale = useLocale();
  const sold = jersey.status === "sold";
  const rest = [jersey.season, jersey.type].flatMap((part) => (part ? [nameOf(part, locale)] : []));

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-4/5 overflow-hidden bg-mist">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt=""
            fill
            sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            className={`object-cover ${sold ? "opacity-50 grayscale" : ""}`}
          />
        ) : (
          <span className="grid h-full place-items-center px-4 text-center text-sm text-steel">{t("noPhoto")}</span>
        )}
        <div className="absolute left-0 top-0 flex flex-col items-start">
          <JerseyBadges jersey={jersey} isNew={isNewIn(jersey, clock.newInDays, clock.now)} />
        </div>
        {jersey.status !== "available" && (
          <p className={`absolute inset-x-0 top-1/2 -translate-y-1/2 py-1 text-center font-display text-3xl sm:text-4xl ${sold ? "bg-ink text-paper" : "bg-accent text-on-accent"}`}>
            {t(jersey.status)}
          </p>
        )}
        {/* One jersey, one size: shown like the label in the neck. */}
        {jersey.size && (
          <p className="absolute bottom-0 right-3 grid min-w-11 place-items-center border-x border-t border-dashed border-steel bg-paper px-2 pb-1.5 pt-2 font-display text-2xl leading-none">
            <span className="sr-only">{t("size")} </span>
            {nameOf(jersey.size, locale)}
          </p>
        )}
      </div>
      <div className={`flex flex-1 flex-col pt-3 ${sold ? "text-steel" : ""}`}>
        <h3 className="text-pretty font-bold leading-snug">
          <Link
            href={`/jerseys/${jersey.slug}`}
            aria-label={jerseyName(jersey, locale)}
            className="after:absolute after:inset-0 group-hover:underline"
          >
            {nameOf(jersey.club, locale)}
            {rest.length > 0 && <span className="block font-normal">{rest.join(" ")}</span>}
          </Link>
        </h3>
        {jersey.condition && (
          <p className="mt-1.5 self-start border border-steel/40 px-1.5 py-0.5 text-xs text-steel">
            {nameOf(jersey.condition, locale)}
          </p>
        )}
        <Price jersey={jersey} className="mt-auto pt-2 font-display text-2xl leading-none" />
      </div>
    </article>
  );
}

export const CARD_GRID = "grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5";

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className={`${CARD_GRID} animate-pulse`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-4/5 bg-mist" />
          <div className="mt-3 h-5 w-3/4 bg-mist" />
          <div className="mt-2 h-5 w-1/2 bg-mist" />
        </div>
      ))}
    </div>
  );
}
