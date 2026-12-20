import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { FilterPanel, type FilterGroup, MobileFilters, SortSelect } from "@/components/public/filters";
import { CARD_GRID, CardSkeletons, JerseyCard } from "@/components/public/jersey-card";
import { Link } from "@/i18n/navigation";
import {
  CHOICE_FILTERS, type ChoiceFilter, filterJerseys, matchesCategory, nameOf, parseFilters, STATUSES,
} from "@/lib/catalog";
import { localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { getJerseys, getLists, getNow, getSite } from "@/lib/site-data";

const PER_PAGE = 24;

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { pages }] = await Promise.all([getLocale(), getSite()]);
  const page = pages.find((p) => p.systemKey === "jerseys");
  if (!page) return {};
  const title = localized(locale, page.title_nl, page.title_en);
  return {
    title: localized(locale, page.meta_title_nl, page.meta_title_en) || title,
    description: localized(locale, page.meta_description_nl, page.meta_description_en),
  };
}

export default async function JerseysPage({ searchParams }: PageProps<"/[locale]/jerseys">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ListSkeleton />}>
        <JerseyList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ListSkeleton() {
  const t = await getTranslations("Jerseys");
  return (
    <div role="status" aria-label={t("loading")}>
      <div className="mb-8 h-14 w-64 animate-pulse bg-mist" />
      <div className="lg:ml-72">
        <CardSkeletons />
      </div>
    </div>
  );
}

async function JerseyList({ searchParams }: Pick<PageProps<"/[locale]/jerseys">, "searchParams">) {
  const [params, locale, t, tj, site, jerseys, lists, now] = await Promise.all([
    searchParams, getLocale(), getTranslations("Jerseys"), getTranslations("Jersey"),
    getSite(), getJerseys(), getLists(), getNow(),
  ]);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) for (const item of [value ?? []].flat()) query.append(key, item);

  const filters = parseFilters(query);
  const clock = { newInDays: site.settings.new_in_days, now };
  const found = filterJerseys(jerseys, filters, { ...clock, categories: site.categories });
  const page = Math.min(100, Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1));
  const shown = found.slice(0, page * PER_PAGE);

  // Only offer choices that lead to at least one jersey, in the order the owner chose.
  const inUse = (filter: ChoiceFilter) => new Set(jerseys.map((j) => j[filter]?.slug));
  const choices = (filter: ChoiceFilter) => {
    const used = inUse(filter);
    const all = filter === "club" ? site.categories : lists[filter];
    const options = all.filter((o) => used.has(o.slug)).map((o) => ({ value: o.slug, label: nameOf(o, locale) }));
    return filter === "club" ? options.toSorted((a, b) => a.label.localeCompare(b.label, locale)) : options;
  };
  const groups: FilterGroup[] = [
    ...CHOICE_FILTERS.map((name) => ({ name, label: tj(name), options: choices(name) })),
    { name: "status", label: t("availability"), options: STATUSES.map((s) => ({ value: s, label: tj(s) })) },
  ];
  const categories = site.categories
    .filter((c) => !c.parentId && !c.rule && jerseys.some((j) => matchesCategory(j, c, clock)))
    .map((c) => ({ value: c.slug, label: nameOf(c, locale) }));

  const category = site.categories.find((c) => c.slug === filters.category);
  const onlyClub = filters.club.length === 1 && site.categories.find((c) => c.slug === filters.club[0]);
  const heading = filters.q
    ? t("searchTitle", { query: filters.q })
    : category
      ? nameOf(category, locale)
      : onlyClub
        ? nameOf(onlyClub, locale)
        : t("title");

  const nextPage = new URLSearchParams(query);
  nextPage.set("page", String(page + 1));
  const panel = { groups, categories, count: found.length };

  return (
    <>
      <h1 className="break-words font-display text-6xl leading-none sm:text-7xl">{heading}</h1>
      {jerseys.length === 0 ? (
        <p className="mt-4 text-lg text-steel">{t("emptyStock")}</p>
      ) : (
        <div className="mt-6 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-12">
          <aside className="hidden lg:block">
            <FilterPanel {...panel} />
          </aside>
          <section aria-label={heading}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p role="status" className="max-lg:sr-only">{t("count", { count: found.length })}</p>
              <MobileFilters {...panel} />
              <SortSelect />
            </div>
            {found.length === 0 ? (
              <div className="bg-mist px-6 py-16 text-center">
                <h2 className="font-display text-4xl">{t("emptyTitle")}</h2>
                <p className="mt-2 text-steel">{t("emptyBody")}</p>
                <Link href="/jerseys" className="mt-6 inline-flex min-h-12 items-center bg-accent px-6 font-semibold text-on-accent">
                  {t("clear")}
                </Link>
              </div>
            ) : (
              <ul className={CARD_GRID}>
                {shown.map((jersey, i) => (
                  <li key={jersey.id} className="grid">
                    <JerseyCard
                      jersey={jersey}
                      clock={clock}
                      eager={i < 2}
                      imageUrl={jersey.images[0] ? imageUrl(jersey.images[0].path) : null}
                    />
                  </li>
                ))}
              </ul>
            )}
            {shown.length < found.length && (
              <div className="mt-12 text-center">
                <Link href={`/jerseys?${nextPage}`} scroll={false} className="inline-flex min-h-12 items-center border-2 border-ink px-8 font-semibold hover:bg-ink hover:text-paper">
                  {t("more")}
                </Link>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
