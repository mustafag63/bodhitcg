import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["nl", "en"],
  defaultLocale: "nl",
  localePrefix: "always",
  // "/" always opens the Dutch site, whatever language the phone is set to.
  localeDetection: false,
  // The pages name their own language versions (see share-meta.ts).
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
