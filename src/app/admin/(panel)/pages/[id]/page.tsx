import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Fresh } from "@/components/admin/fresh";
import { PageForm, type PageValues } from "@/components/admin/page-form";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { richText } from "@/lib/rich-text";
import { storedImage } from "@/lib/stored-image";

export const instant = false;
export const metadata: Metadata = { title: "Page" };

const EMPTY: PageValues = {
  title_nl: "", title_en: "", slug: "", body_nl: null, body_en: null, meta_title_nl: "", meta_title_en: "",
  meta_description_nl: "", meta_description_en: "", image: null,
};

/** "new" adds a page, anything else is the id of an existing one. */
export default async function EditPagePage({ params }: PageProps<"/admin/pages/[id]">) {
  const db = await authorizedDb();
  const { id } = await params;
  const back = { href: "/admin/pages", label: "Pages" };
  if (id === "new") {
    return (
      <>
        <PageHeader title="Add page" back={back} />
        <Fresh><PageForm id={null} system={null} initial={EMPTY} /></Fresh>
      </>
    );
  }

  if (!z.uuid().safeParse(id).success) notFound();
  const { data: p, error } = await db.from("pages").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (error) throw error;
  if (!p) notFound();
  return (
    <>
      <PageHeader title={`Edit ${p.title_en || p.title_nl}`} back={back} />
      <Fresh version={p.updated_at}>
        <PageForm
          id={id}
          system={p.system_key as "home" | "cards" | null}
          initial={{
            title_nl: p.title_nl, title_en: p.title_en, slug: p.slug, body_nl: richText(p.body_nl), body_en: richText(p.body_en),
            meta_title_nl: p.meta_title_nl, meta_title_en: p.meta_title_en, meta_description_nl: p.meta_description_nl,
            meta_description_en: p.meta_description_en, image: storedImage(p.og_image_path),
          }}
        />
      </Fresh>
    </>
  );
}
