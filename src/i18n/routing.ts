import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["nl", "en"],
  defaultLocale: "nl",
  localePrefix: "always",
  // "/" always opens the Dutch site, whatever language the phone is set to.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
