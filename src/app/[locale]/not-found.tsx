import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("NotFound");

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-7xl leading-none sm:text-9xl">{t("title")}</h1>
      <p className="mt-4 max-w-prose text-lg text-steel">{t("body")}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/jerseys" className="inline-flex min-h-12 items-center bg-accent px-6 font-semibold text-on-accent">
          {t("jerseys")}
        </Link>
        <Link href="/" className="inline-flex min-h-12 items-center border-2 border-ink px-6 font-semibold">
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
