import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <section className="flex flex-1 items-end bg-accent text-on-accent">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="max-w-[12ch] text-balance font-display text-7xl leading-[0.9] sm:text-9xl">
          {t("title")}
        </h1>
        <p className="mt-6 max-w-prose text-lg font-medium">{t("intro")}</p>
      </div>
    </section>
  );
}
