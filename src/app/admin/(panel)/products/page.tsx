import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductFilters } from "@/components/admin/product-filters";
import { ProductTable } from "@/components/admin/product-table";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { authorizedDb } from "@/lib/auth/session";
import { currentPrice, filterProducts, gradeLabel, parseFilters } from "@/lib/catalog";
import { loadCategories, loadLists, loadProducts } from "@/lib/catalog-data";
import { formatPrice } from "@/lib/format";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Products" };

const PER_PAGE = 50;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const db = await authorizedDb();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    for (const item of [value ?? []].flat()) query.append(key, item);

  // Filters here are by set, type and status only, so the "new in" period does not matter.
  const [products, categories, lists] = await Promise.all([loadProducts(db), loadCategories(db), loadLists(db)]);
  const found = filterProducts(products, parseFilters(query), { categories, newInDays: 14, now: new Date().getTime() });
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(query.get("page")) || 1));
  const pageHref = (n: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(n));
    return `/admin/products?${next}`;
  };

  const rows = found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((product) => {
    const price = currentPrice(product);
    return {
      id: product.id,
      slug: product.slug,
      name: [product.name, product.number].filter(Boolean).join(" "),
      details: [
        product.set && (product.set.en || product.set.nl),
        gradeLabel(product, "en") ?? product.condition?.en ?? product.kind?.en ?? product.type.en,
        price === null ? "Price on request" : formatPrice(price, "en"),
      ]
        .filter(Boolean)
        .join(", "),
      status: product.status,
      quantity: product.quantity,
      reserved: product.reserved,
      image: product.images[0] ? imageUrl(product.images[0].path) : null,
    };
  });

  return (
    <>
      <PageHeader title="Products">
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus aria-hidden />
            Add product
          </Link>
        </Button>
      </PageHeader>

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No products yet</p>
          <p className="mt-1 text-muted-foreground">Add your first product and it appears on the site right away.</p>
        </div>
      ) : (
        <>
          <ProductFilters
            types={lists.type.map((t) => ({ slug: t.slug, name: t.en || t.nl }))}
            sets={categories
              .filter((c) => products.some((p) => p.set?.id === c.id))
              .map((c) => ({ slug: c.slug, name: c.en || c.nl }))
              .toSorted((a, b) => a.name.localeCompare(b.name))}
          />
          <p className="my-3 text-sm text-muted-foreground" aria-live="polite">
            {found.length === 1 ? "1 product" : `${found.length} products`}
          </p>
          <ProductTable key={query.toString()} rows={rows} />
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
