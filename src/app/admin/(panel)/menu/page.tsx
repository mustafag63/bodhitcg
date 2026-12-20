import type { Metadata } from "next";
import { Fresh } from "@/components/admin/fresh";
import { LinkListEditor } from "@/components/admin/link-list-editor";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { describeLink, loadLinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";

export const instant = false;
export const metadata: Metadata = { title: "Menu" };

export default async function MenuPage() {
  const db = await authorizedDb();
  const [items, targets] = await Promise.all([
    db.from("menu_items").select("id, label_nl, label_en, link, active").is("deleted_at", null).order("position"),
    loadLinkTargets(db),
  ]);
  if (items.error) throw items.error;
  const rows = items.data.map((item) => ({ ...item, link: item.link as SiteLink, help: describeLink(item.link, targets) }));

  return (
    <>
      <PageHeader title="Menu" help="The links at the top of every page. Drag to change the order." />
      <Fresh version={JSON.stringify(rows.toSorted((a, b) => a.id.localeCompare(b.id)))}>
        <LinkListEditor rows={rows} targets={targets} />
      </Fresh>
    </>
  );
}
