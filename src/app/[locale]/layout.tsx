import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminBar, LoggedOutToast } from "@/components/public/editor";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { routing } from "@/i18n/routing";
import { localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { shareMeta } from "@/lib/share-meta";
import { getSite } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";
import { INK, themeToCssVars } from "@/lib/theme";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t, { settings, pages }] = await Promise.all([getLocale(), getTranslations("Home"), getSite()]);
  const home = pages.find((p) => p.systemKey === "home");
  const name = settings.site_name;
  const title = (home && localized(locale, home.meta_title_nl, home.meta_title_en)) || name;
  const icon = settings.favicon_path ? imageUrl(settings.favicon_path) : "/icon.svg";
  return {
    ...(await shareMeta({
      title,
      description:
        (home && localized(locale, home.meta_description_nl, home.meta_description_en)) || t("metaDescription"),
      path: "",
      page: home,
    })),
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s | ${name}` },
    icons: { icon, ...(settings.favicon_path && { apple: icon }) },
  };
}

export const viewport: Viewport = { themeColor: INK };

export default async function PublicLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const [t, { theme }] = await Promise.all([getTranslations("Common"), getSite()]);

  return (
    <html lang={locale} className={fontVariables} style={themeToCssVars(theme)}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-accent focus:p-3 focus:text-on-accent"
          >
            {t("skipToContent")}
          </a>
          <AdminBar />
          <SiteHeader />
          <main id="content" className="flex flex-1 flex-col">
            {children}
          </main>
          <SiteFooter />
          <LoggedOutToast message={t("loggedOut")} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
