import { ExternalLink, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { ContentList } from "@/components/admin/content-list";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { SECTION_INFO } from "@/components/admin/section-info";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SECTION_TYPES, type SectionType } from "@/lib/admin-input";
import { authorizedDb } from "@/lib/auth/session";
import { imageUrl } from "@/lib/images";

export const instant = false;
export const metadata: Metadata = { title: "Homepage" };

export default async function HomepagePage() {
  const db = await authorizedDb();
  const [sections, slides, settings] = await Promise.all([
    db.from("home_sections").select("id, type, title_nl, title_en, active, updated_at").is("deleted_at", null).order("position"),
    db.from("hero_slides").select("id, title_nl, title_en, image_path, active, updated_at").is("deleted_at", null).order("position"),
    db.from("site_settings").select("announcement_active, announcement_nl, announcement_en").single(),
  ]);
  const error = sections.error ?? slides.error ?? settings.error;
  if (error) throw error;

  const version = (rows: { id: string; updated_at: string }[]) => rows.map((r) => r.id).toSorted().join();
  const canAdd = SECTION_TYPES.filter((t) => t !== "hero" || !sections.data!.some((s) => s.type === "hero"));

  return (
    <>
      <PageHeader title="Homepage" help="Drag to change the order. The switch shows or hides a part. Empty parts are never shown.">
        <Button asChild variant="outline">
          <a href="/nl" target="_blank"><ExternalLink aria-hidden />View</a>
        </Button>
      </PageHeader>
      <div className="grid gap-8">
        <section aria-labelledby="sections">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="sections" className="text-lg font-bold">Sections</h2>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline"><Plus aria-hidden />Add section</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 [&_[role=menuitem]]:min-h-11">
                {canAdd.map((type) => (
                  <DropdownMenuItem key={type} asChild>
                    <Link href={`/admin/homepage/sections/new?type=${type}`}>{SECTION_INFO[type].name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Fresh version={version(sections.data!)}>
            <ContentList
              table="home_sections"
              rows={sections.data!.map((s) => {
                const info = SECTION_INFO[s.type as SectionType];
                const title = s.title_en || s.title_nl;
                return { id: s.id, name: info.name, help: title || info.help, active: s.active, href: `/admin/homepage/sections/${s.id}` };
              })}
            />
          </Fresh>
        </section>

        <section aria-labelledby="slides">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="slides" className="text-lg font-bold">Slides</h2>
            <Button asChild variant="outline">
              <Link href="/admin/homepage/slides/new"><Plus aria-hidden />Add slide</Link>
            </Button>
          </div>
          {slides.data!.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
              No slides yet. Add one with a nice photo to open the homepage with.
            </p>
          ) : (
            <Fresh version={version(slides.data!)}>
              <ContentList
                table="hero_slides"
                rows={slides.data!.map((s) => ({
                  id: s.id,
                  name: s.title_en || s.title_nl || "Slide without title",
                  help: "Shown on the homepage",
                  active: s.active,
                  href: `/admin/homepage/slides/${s.id}`,
                  image: s.image_path && imageUrl(s.image_path),
                }))}
              />
            </Fresh>
          )}
        </section>

        <Fresh version={JSON.stringify(settings.data)}>
          <AnnouncementForm initial={settings.data!} />
        </Fresh>
      </div>
    </>
  );
}
