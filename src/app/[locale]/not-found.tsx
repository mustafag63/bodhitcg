import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("NotFound");

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="display text-balance text-4xl sm:text-6xl">{t("title")}</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">{t("body")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/cards" className="inline-flex min-h-12 items-center rounded-lg bg-accent px-6 font-semibold text-on-accent">
          {t("cards")}
        </Link>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-lg border-2 border-edge px-6 font-semibold">
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
