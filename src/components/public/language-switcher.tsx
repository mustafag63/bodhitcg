"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LANGUAGE_NAMES = { nl: "Nederlands", en: "English" } as const;

/** Keeps the visitor on the same page, with the same filters. */
export function LanguageSwitcher() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return <LanguageLinks href={query ? `${pathname}?${query}` : pathname} />;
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
          scroll={false}
          aria-current={locale === current ? "true" : undefined}
          className="grid h-11 w-9 place-items-center text-sm font-semibold uppercase text-muted hover:text-snow aria-[current]:text-accent-on-ink sm:w-11"
        >
          <span>
            {locale}
            <span className="sr-only"> {LANGUAGE_NAMES[locale]}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
