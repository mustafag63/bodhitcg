import { getTranslations } from "next-intl/server";
import { CARD_GRID, JerseyCard } from "@/components/public/jersey-card";
import { Link } from "@/i18n/navigation";
import { isNewIn } from "@/lib/catalog";
import { imageUrl } from "@/lib/images";
import { getJerseys, getNow, getSite } from "@/lib/site-data";

/** A simple start page. The homepage builder replaces this with the owner's own sections. */
export default async function HomePage() {
  const [t, { settings }, jerseys, now] = await Promise.all([
    getTranslations("Home"), getSite(), getJerseys(), getNow(),
  ]);
  const clock = { newInDays: settings.new_in_days, now };
  const fresh = jerseys.filter((j) => j.status !== "sold" && isNewIn(j, clock.newInDays, now)).slice(0, 6);

  return (
    <>
      <section className="bg-accent text-on-accent">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[12ch] text-balance font-display text-7xl leading-[0.9] sm:text-9xl">{t("title")}</h1>
          <Link href="/jerseys" className="mt-8 inline-flex min-h-13 items-center bg-ink px-7 text-lg font-bold text-paper">
            {t("viewAll")}
          </Link>
        </div>
      </section>
      {fresh.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
          <h2 className="mb-5 font-display text-5xl leading-none">{t("newIn")}</h2>
          <ul className={CARD_GRID}>
            {fresh.map((jersey) => (
              <li key={jersey.id} className="grid">
                <JerseyCard jersey={jersey} clock={clock} imageUrl={jersey.images[0] ? imageUrl(jersey.images[0].path) : null} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
