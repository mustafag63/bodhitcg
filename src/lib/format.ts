import type { Locale } from "@/i18n/routing";

/** "€ 75" in Dutch, "€75" in English. Cents only when there are any. */
export function formatPrice(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** Dutch text stands in wherever the English version is still empty. */
export function localized(locale: Locale, nl: string, en: string): string {
  return (locale === "en" && en.trim()) || nl;
}
