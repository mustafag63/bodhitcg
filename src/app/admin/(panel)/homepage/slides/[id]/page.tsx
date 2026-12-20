import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { SlideForm, type SlideValues } from "@/components/admin/section-form";
import { authorizedDb } from "@/lib/auth/session";
import { loadLinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";
import { storedImage } from "@/lib/stored-image";

export const instant = false;
export const metadata: Metadata = { title: "Slide" };

const EMPTY: SlideValues = {
  image: null, title_nl: "", title_en: "", subtitle_nl: "", subtitle_en: "", button_nl: "", button_en: "", link: { type: "none" },
};

/** "new" adds a slide, anything else is the id of an existing one. */
export default async function SlidePage({ params }: PageProps<"/admin/homepage/slides/[id]">) {
  const db = await authorizedDb();
  const [{ id }, targets] = await Promise.all([params, loadLinkTargets(db)]);

  let initial = EMPTY;
  let version = "";
  if (id !== "new") {
    if (!z.uuid().safeParse(id).success) notFound();
    const { data: s, error } = await db.from("hero_slides").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
    if (error) throw error;
    if (!s) notFound();
    version = s.updated_at;
    initial = {
      image: storedImage(s.image_path), title_nl: s.title_nl, title_en: s.title_en, subtitle_nl: s.subtitle_nl,
      subtitle_en: s.subtitle_en, button_nl: s.button_nl, button_en: s.button_en, link: s.link as SiteLink,
    };
  }

  return (
    <>
      <PageHeader title={id === "new" ? "Add slide" : "Edit slide"} back={{ href: "/admin/homepage", label: "Homepage" }} />
      <Fresh version={version}>
        <SlideForm id={id === "new" ? null : id} initial={initial} targets={targets} />
      </Fresh>
    </>
  );
}
