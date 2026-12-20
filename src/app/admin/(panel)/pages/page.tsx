import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { PageSwitch } from "@/components/admin/page-switch";
import { Button } from "@/components/ui/button";
import { authorizedDb } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  const db = await authorizedDb();
  const { data: pages, error } = await db
    .from("pages")
    .select("id, system_key, slug, title_nl, title_en, active")
    .is("deleted_at", null)
    .order("created_at");
  if (error) throw error;

  return (
    <>
      <PageHeader title="Pages" help="For example About us, Shipping or Privacy. Add a page to the menu or footer to make it easy to find.">
        <Button asChild>
          <Link href="/admin/pages/new"><Plus aria-hidden />Add page</Link>
        </Button>
      </PageHeader>
      <ul className="divide-y rounded-xl border bg-card">
        {pages.map((page) => {
          const name = page.title_en || page.title_nl;
          return (
            <li key={page.id} className="flex items-center gap-1 pr-3">
              <Link href={`/admin/pages/${page.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {page.system_key ? "Built-in: title, Google text and picture" : page.active ? `/nl/${page.slug}` : "Hidden"}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
              {!page.system_key && <PageSwitch id={page.id} name={name} active={page.active} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
