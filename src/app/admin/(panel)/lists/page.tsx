import type { Metadata } from "next";
import Link from "next/link";
import { Fresh } from "@/components/admin/fresh";
import { ListEditor } from "@/components/admin/list-editor";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { type ListName, LISTS, loadLists } from "@/lib/catalog-data";

export const instant = false;
export const metadata: Metadata = { title: "Lists" };

const TABS: Record<ListName, { label: string; add: string }> = {
  rarity: { label: "Rarities", add: "Add rarity" },
  language: { label: "Languages", add: "Add language" },
  sealed_kind: { label: "Sealed kinds", add: "Add sealed kind" },
  grader: { label: "Grading companies", add: "Add grading company" },
  type: { label: "Product types", add: "Add product type" },
  condition: { label: "Conditions", add: "Add condition" },
  badge: { label: "Badges", add: "Add badge" },
};

export default async function ListsPage({ searchParams }: PageProps<"/admin/lists">) {
  const db = await authorizedDb();
  const [{ list: wanted }, lists] = await Promise.all([searchParams, loadLists(db)]);
  const list = LISTS.find((l) => l === wanted) ?? "rarity";

  return (
    <>
      <PageHeader title="Lists" help="The choices in the product form and the filters on the site. Drag to change their order." />
      <nav aria-label="Lists" className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4">
        {(Object.keys(TABS) as ListName[]).map((name) => (
          <Link
            key={name}
            href={`/admin/lists?list=${name}`}
            aria-current={name === list ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border bg-card px-4 text-sm font-medium aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-white"
          >
            {TABS[name].label}
          </Link>
        ))}
      </nav>
      <Fresh version={list + JSON.stringify(lists[list].toSorted((a, b) => a.id.localeCompare(b.id)))}>
        <ListEditor list={list} options={lists[list]} addLabel={TABS[list].add} />
      </Fresh>
    </>
  );
}
