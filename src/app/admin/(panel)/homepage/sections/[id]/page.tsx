import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { SectionForm, type SectionValues } from "@/components/admin/section-form";
import { SECTION_INFO } from "@/components/admin/section-info";
import { SECTION_TYPES, type SectionType } from "@/lib/admin-input";
import { authorizedDb } from "@/lib/auth/session";
import { loadLinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";
import { richText } from "@/lib/rich-text";
import { storedImage } from "@/lib/stored-image";

export const instant = false;
export const metadata: Metadata = { title: "Section" };

const EMPTY: SectionValues = {
  title_nl: "", title_en: "", body_nl: null, body_en: null, image: null, button_nl: "", button_en: "", link: { type: "none" },
};

/** "new" adds a section of the chosen type, anything else is the id of an existing one. */
export default async function SectionPage({ params, searchParams }: PageProps<"/admin/homepage/sections/[id]">) {
  const db = await authorizedDb();
  const [{ id }, query, targets] = await Promise.all([params, searchParams, loadLinkTargets(db)]);

  let type: SectionType;
  let initial = EMPTY;
  let version = "";
  if (id === "new") {
    const chosen = z.enum(SECTION_TYPES).safeParse(query.type);
    if (!chosen.success) notFound();
    type = chosen.data;
    version = type;
  } else {
    if (!z.uuid().safeParse(id).success) notFound();
    const { data: s, error } = await db.from("home_sections").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
    if (error) throw error;
    if (!s) notFound();
    type = s.type as SectionType;
    version = s.updated_at;
    initial = {
      title_nl: s.title_nl, title_en: s.title_en, body_nl: richText(s.body_nl), body_en: richText(s.body_en),
      image: storedImage(s.image_path), button_nl: s.button_nl, button_en: s.button_en, link: s.link as SiteLink,
    };
  }

  const info = SECTION_INFO[type];
  return (
    <>
      <PageHeader title={info.name} help={info.help} back={{ href: "/admin/homepage", label: "Homepage" }} />
      <Fresh version={version}>
        <SectionForm id={id === "new" ? null : id} type={type} initial={initial} targets={targets} />
      </Fresh>
    </>
  );
}
