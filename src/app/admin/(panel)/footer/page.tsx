import type { Metadata } from "next";
import { FooterColumns } from "@/components/admin/footer-columns";
import { FooterForm } from "@/components/admin/footer-form";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { describeLink, loadLinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";

export const instant = false;
export const metadata: Metadata = { title: "Footer" };

export default async function FooterPage() {
  const db = await authorizedDb();
  const [columns, links, settings, targets] = await Promise.all([
    db.from("footer_columns").select("id, title_nl, title_en").is("deleted_at", null).order("position"),
    db.from("footer_links").select("id, column_id, label_nl, label_en, link").is("deleted_at", null).order("position"),
    db
      .from("site_settings")
      .select("footer_contact_nl, footer_contact_en, copyright_nl, copyright_en, disclaimer_nl, disclaimer_en, social_links, show_admin_link")
      .single(),
    loadLinkTargets(db),
  ]);
  const error = columns.error ?? links.error ?? settings.error;
  if (error) throw error;

  const rows = columns.data!.map((column) => ({
    ...column,
    links: links.data!
      .filter((l) => l.column_id === column.id)
      .map(({ id, label_nl, label_en, link }) => ({ id, label_nl, label_en, link: link as SiteLink, help: describeLink(link, targets) })),
  }));
  // Dragging changes only the order, and that should not reload the list under the finger.
  const version = JSON.stringify(
    rows.map((c) => ({ ...c, links: c.links.toSorted((a, b) => a.id.localeCompare(b.id)) })).toSorted((a, b) => a.id.localeCompare(b.id)),
  );

  return (
    <>
      <PageHeader title="Footer" help="The bottom of every page." />
      <div className="grid gap-8">
        <Fresh version={version}>
          <FooterColumns columns={rows} targets={targets} />
        </Fresh>
        <Fresh version={JSON.stringify(settings.data)}>
          <FooterForm initial={{ ...settings.data!, social_links: settings.data!.social_links as { name: string; url: string }[] }} />
        </Fresh>
      </div>
    </>
  );
}
