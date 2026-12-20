import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { FilterPanel, type FilterGroup, MobileFilters, SortSelect } from "@/components/public/filters";
import { CARD_GRID, CardSkeletons, ProductCard } from "@/components/public/product-card";
import { Link } from "@/i18n/navigation";
import {
  CHOICE_FILTERS, type ChoiceFilter, filterProducts, matchesCategory, nameOf, parseFilters, STATUSES, VARIANTS,
} from "@/lib/catalog";
import { localized } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { shareMeta } from "@/lib/share-meta";
import { getProducts, getLists, getNow, getSite } from "@/lib/site-data";

const PER_PAGE = 24;

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { pages }] = await Promise.all([getLocale(), getSite()]);
  const page = pages.find((p) => p.systemKey === "cards");
  if (!page) return {};
  return shareMeta({
    title: localized(locale, page.meta_title_nl, page.meta_title_en) || localized(locale, page.title_nl, page.title_en),
    description: localized(locale, page.meta_description_nl, page.meta_description_en),
    path: "/cards",
    page,
  });
}

export default async function CardsPage({ searchParams }: PageProps<"/[locale]/cards">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ListSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ListSkeleton() {
  const t = await getTranslations("Cards");
  return (
    <div role="status" aria-label={t("loading")}>
      <div className="mb-8 h-14 w-64 animate-pulse rounded bg-panel" />
      <div className="lg:ml-72">
        <CardSkeletons />
      </div>
    </div>
  );
}

async function ProductList({ searchParams }: Pick<PageProps<"/[locale]/cards">, "searchParams">) {
  const [params, locale, t, tp, site, products, lists, now] = await Promise.all([
    searchParams, getLocale(), getTranslations("Cards"), getTranslations("Product"),
    getSite(), getProducts(), getLists(), getNow(),
  ]);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) for (const item of [value ?? []].flat()) query.append(key, item);

  const filters = parseFilters(query);
  const clock = { newInDays: site.settings.new_in_days, now };
  const found = filterProducts(products, filters, { ...clock, categories: site.categories });
  const page = Math.min(100, Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1));
  const shown = found.slice(0, page * PER_PAGE);

  // Only offer choices that lead to at least one product, in the order the owner chose.
  const inUse = (filter: ChoiceFilter) => new Set(products.map((p) => p[filter]?.slug));
  const choices = (filter: ChoiceFilter) => {
    const used = inUse(filter);
    const all = filter === "set" ? site.categories : lists[filter === "kind" ? "sealed_kind" : filter];
    const options = all.filter((o) => used.has(o.slug)).map((o) => ({ value: o.slug, label: nameOf(o, locale) }));
    return filter === "set" ? options.toSorted((a, b) => a.label.localeCompare(b.label, locale)) : options;
  };
  const groups: FilterGroup[] = [
    ...CHOICE_FILTERS.map((name) => ({ name, label: tp(name), options: choices(name), open: name === "set" || name === "type" })),
    {
      name: "grade",
      label: tp("grade"),
      options: [...new Set(products.flatMap((p) => p.grade ?? []))].sort((a, b) => b - a).map((g) => ({ value: String(g), label: String(g) })),
    },
    {
      name: "variant",
      label: tp("variant"),
      options: VARIANTS.filter((v) => products.some((p) => p.variants.includes(v))).map((v) => ({ value: v, label: tp(v) })),
    },
    { name: "status", label: t("availability"), options: STATUSES.map((s) => ({ value: s, label: tp(s) })) },
  ];
  const categories = site.categories
    .filter((c) => !c.parentId && !c.rule && products.some((p) => matchesCategory(p, c, clock)))
    .map((c) => ({ value: c.slug, label: nameOf(c, locale) }));

  const category = site.categories.find((c) => c.slug === filters.category);
  const onlySet = filters.set.length === 1 && site.categories.find((c) => c.slug === filters.set[0]);
  const allCards = site.pages.find((p) => p.systemKey === "cards");
  const heading = filters.q
    ? t("searchTitle", { query: filters.q })
    : category
      ? nameOf(category, locale)
      : onlySet
        ? nameOf(onlySet, locale)
        : localized(locale, allCards?.title_nl ?? "", allCards?.title_en ?? "");

  const nextPage = new URLSearchParams(query);
  nextPage.set("page", String(page + 1));
  const panel = { groups, categories, count: found.length };

  return (
    <>
      <h1 className="text-balance break-words display text-4xl sm:text-5xl">{heading}</h1>
      {products.length === 0 ? (
        <p className="mt-4 text-lg text-muted">{t("emptyStock")}</p>
      ) : (
        <div className="mt-6 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-12">
          <aside className="hidden lg:block">
            <FilterPanel {...panel} />
          </aside>
          <section aria-label={heading}>
            <h2 className="sr-only">{heading}</h2>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p role="status" className="max-lg:sr-only">{t("count", { count: found.length })}</p>
              <MobileFilters {...panel} />
              <SortSelect />
            </div>
            {found.length === 0 ? (
              <div className="rounded-xl bg-panel px-6 py-16 text-center">
                <h2 className="display text-2xl">{t("emptyTitle")}</h2>
                <p className="mt-2 text-muted">{t("emptyBody")}</p>
                <Link href="/cards" className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-accent px-6 font-semibold text-on-accent">
                  {t("clear")}
                </Link>
              </div>
            ) : (
              <ul className={CARD_GRID}>
                {shown.map((product, i) => (
                  <li key={product.id} className="grid">
                    <ProductCard
                      product={product}
                      clock={clock}
                      eager={i < 2}
                      imageUrl={product.images[0] ? imageUrl(product.images[0].path) : null}
                    />
                  </li>
                ))}
              </ul>
            )}
            {shown.length < found.length && (
              <div className="mt-12 text-center">
                <Link href={`/cards?${nextPage}`} scroll={false} className="inline-flex min-h-12 items-center rounded-lg border-2 border-edge px-8 font-semibold hover:bg-panel">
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
