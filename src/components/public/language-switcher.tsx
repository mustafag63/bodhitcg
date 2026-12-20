"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LANGUAGE_NAMES = { nl: "Nederlands", en: "English" } as const;

export function LanguageSwitcher() {
  const pathname = usePathname();
  return <LanguageLinks href={pathname} />;
}

/** Also rendered on its own as the fallback while the current path is not known yet. */
export function LanguageLinks({ href }: { href: string }) {
  const t = useTranslations("Common");
  const current = useLocale();

  return (
    <nav aria-label={t("switchLanguage")} className="flex">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={href}
          locale={locale}
          hrefLang={locale}
          lang={locale}
          aria-label={LANGUAGE_NAMES[locale]}
          aria-current={locale === current ? "true" : undefined}
          className="grid size-11 place-items-center text-sm font-semibold uppercase text-paper/70 hover:text-paper aria-[current]:text-accent-on-ink"
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}
