import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { nameOf } from "@/lib/catalog";
import { localized } from "@/lib/format";
import { categoryHref, resolveLink } from "@/lib/links";
import { getSets, getSite } from "@/lib/site-data";
import { Logo } from "./logo";
import { LanguageLinks, LanguageSwitcher } from "./language-switcher";
import { Search } from "./search";
import { type MenuEntry, MobileMenu, SiteMenu } from "./site-menu";

export async function SiteHeader() {
  const [locale, t, site, eras] = await Promise.all([
    getLocale(), getTranslations("Common"), getSite(), getSets(),
  ]);
  const { settings } = site;

  const groups = eras.map(({ category, sets }) => ({
    id: category.id,
    name: nameOf(category, locale),
    href: categoryHref(category),
    sets: sets.map((set) => ({ id: set.id, name: nameOf(set, locale), href: categoryHref(set) })),
  }));

  // Items that point to something deleted, or to an empty list of sets, are left out.
  const menu = site.menu.flatMap((item): MenuEntry[] => {
    const label = localized(locale, item.label_nl, item.label_en);
    if ((item.link as { type?: string }).type === "sets") {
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
      <header className="sticky top-(--admin-bar) z-40 border-b border-line bg-ink">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-2 sm:px-6">
          <MobileMenu menu={menu} closeLabel={t("close")} />
          <Link href="/" className="mr-auto whitespace-nowrap px-1 display text-lg lg:mr-6">
            <Logo settings={settings} />
          </Link>
          <SiteMenu menu={menu} />
          <Search closeLabel={t("close")} />
          <Suspense fallback={<LanguageLinks href="/" />}>
            <LanguageSwitcher />
          </Suspense>
        </div>
      </header>
    </>
  );
}
