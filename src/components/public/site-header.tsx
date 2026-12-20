import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { nameOf } from "@/lib/catalog";
import { localized } from "@/lib/format";
import { categoryHref, resolveLink } from "@/lib/links";
import { getCompetitions, getSite } from "@/lib/site-data";
import { LanguageLinks, LanguageSwitcher } from "./language-switcher";
import { type MenuEntry, MobileMenu, SearchButton, SiteMenu } from "./site-menu";

export async function SiteHeader() {
  const [locale, t, site, competitions] = await Promise.all([
    getLocale(), getTranslations("Common"), getSite(), getCompetitions(),
  ]);
  const { settings } = site;

  const groups = competitions.map(({ category, clubs }) => ({
    id: category.id,
    name: nameOf(category, locale),
    href: categoryHref(category),
    clubs: clubs.map((club) => ({ id: club.id, name: nameOf(club, locale), href: categoryHref(club) })),
  }));

  // Items that point to something deleted, or to an empty competitions list, are left out.
  const menu = site.menu.flatMap((item): MenuEntry[] => {
    const label = localized(locale, item.label_nl, item.label_en);
    if ((item.link as { type?: string }).type === "competitions") {
      return groups.length ? [{ id: item.id, label, groups }] : [];
    }
    const link = resolveLink(item.link, site);
    return link ? [{ id: item.id, label, ...link }] : [];
  });

  const announcement = localized(locale, settings.announcement_nl, settings.announcement_en);

  return (
    <>
      {settings.announcement_active && announcement && (
        <p className="bg-accent px-4 py-2 text-center text-sm font-semibold text-on-accent">{announcement}</p>
      )}
      <header className="sticky top-0 z-40 bg-ink text-paper">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-2 sm:px-6">
          <MobileMenu menu={menu} closeLabel={t("close")} />
          <Link href="/" className="mr-auto whitespace-nowrap px-1 text-xl font-extrabold tracking-tight lg:mr-6">
            {settings.site_name}
          </Link>
          <SiteMenu menu={menu} />
          <SearchButton closeLabel={t("close")} />
          <Suspense fallback={<LanguageLinks href="/" />}>
            <LanguageSwitcher />
          </Suspense>
        </div>
      </header>
    </>
  );
}
