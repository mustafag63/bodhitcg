import { getTranslations } from "next-intl/server";
import { CARD_GRID, ProductCard } from "@/components/public/product-card";
import { Link } from "@/i18n/navigation";
import { isNewIn } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { getProducts, getNow, getSite } from "@/lib/site-data";

/** A simple start page. The homepage builder replaces this with the owner's own sections. */
export default async function HomePage() {
  const [t, { settings }, products, now] = await Promise.all([
    getTranslations("Home"), getSite(), getProducts(), getNow(),
  ]);
  const clock = { newInDays: settings.new_in_days, now };
  const fresh = products.filter((p) => p.status !== "sold" && isNewIn(p, clock.newInDays, now)).slice(0, 6);

  return (
    <>
      <section className="border-b border-line bg-panel">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[16ch] text-balance display text-4xl sm:text-6xl">{t("title")}</h1>
          <Link href="/cards" className="mt-8 inline-flex min-h-13 items-center rounded-lg bg-accent px-7 text-lg font-bold text-on-accent">
            {t("viewAll")}
          </Link>
        </div>
      </section>
      {fresh.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
          <h2 className="mb-5 display text-3xl">{t("newIn")}</h2>
          <ul className={CARD_GRID}>
            {fresh.map((product) => (
              <li key={product.id} className="grid">
                <ProductCard product={product} clock={clock} imageUrl={product.images[0] ? imageUrl(product.images[0].path) : null} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
