import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JerseyFilters } from "@/components/admin/jersey-filters";
import { JerseyTable } from "@/components/admin/jersey-table";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { authorizedDb } from "@/lib/auth/session";
import { currentPrice, filterJerseys, jerseyName, parseFilters } from "@/lib/catalog";
import { loadCategories, loadJerseys } from "@/lib/catalog-data";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Jerseys" };

const PER_PAGE = 50;

export default async function JerseysPage({ searchParams }: PageProps<"/admin/jerseys">) {
  const db = await authorizedDb();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    for (const item of [value ?? []].flat()) query.append(key, item);

  // Filters here are by club and status only, so the "new in" period does not matter.
  const [jerseys, categories] = await Promise.all([loadJerseys(db), loadCategories(db)]);
  const found = filterJerseys(jerseys, parseFilters(query), { categories, newInDays: 14, now: new Date().getTime() });
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(query.get("page")) || 1));
  const pageHref = (n: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(n));
    return `/admin/jerseys?${next}`;
  };

  const rows = found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((jersey) => {
    const price = currentPrice(jersey);
    return {
      id: jersey.id,
      slug: jersey.slug,
      name: jerseyName(jersey, "en"),
      details: [
        jersey.size?.nl,
        price === null ? "Price on request" : formatPrice(price, "en"),
        [jersey.playerName, jersey.playerNumber].filter(Boolean).join(" "),
      ]
        .filter(Boolean)
        .join(", "),
      status: jersey.status,
      image: jersey.images[0] ? imageUrl(jersey.images[0].path) : null,
    };
  });

  return (
    <>
      <PageHeader title="Jerseys">
        <Button asChild>
          <Link href="/admin/jerseys/new">
            <Plus aria-hidden />
            Add jersey
          </Link>
        </Button>
      </PageHeader>

      {jerseys.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No jerseys yet</p>
          <p className="mt-1 text-muted-foreground">Add your first jersey and it appears on the site right away.</p>
        </div>
      ) : (
        <>
          <JerseyFilters
            clubs={categories
              .filter((c) => jerseys.some((j) => j.club.id === c.id))
              .map((c) => ({ slug: c.slug, name: c.en || c.nl }))
              .toSorted((a, b) => a.name.localeCompare(b.name))}
          />
          <p className="my-3 text-sm text-muted-foreground" aria-live="polite">
            {found.length === 1 ? "1 jersey" : `${found.length} jerseys`}
          </p>
          <JerseyTable key={query.toString()} rows={rows} />
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between">
              <Button asChild variant="outline" className={page === 1 ? "invisible" : ""}>
                <Link href={pageHref(page - 1)}>Previous</Link>
              </Button>
              <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
              <Button asChild variant="outline" className={page === pages ? "invisible" : ""}>
                <Link href={pageHref(page + 1)}>Next</Link>
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
