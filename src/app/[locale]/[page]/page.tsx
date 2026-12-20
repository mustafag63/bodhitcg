import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { EditLink } from "@/components/public/edit-link";
import { localizedText, RichText } from "@/components/public/rich-text";
import { localized } from "@/lib/format";
import { shareMeta } from "@/lib/share-meta";
import { getPage, getSite } from "@/lib/site-data";

// The same as for products: complete previews, and a real 404 for a page that does not exist.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  const own = (await getSite()).pages.filter((p) => !p.systemKey);
  // At least one is required.
  return own.length ? own.map(({ slug }) => ({ page: slug })) : [{ page: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[page]">): Promise<Metadata> {
  const [{ page: slug }, locale] = await Promise.all([params, getLocale()]);
  const page = await getPage(slug);
  if (!page) return {};
  return shareMeta({
    title: localized(locale, page.meta_title_nl, page.meta_title_en) || localized(locale, page.title_nl, page.title_en),
    description: localized(locale, page.meta_description_nl, page.meta_description_en),
    path: `/${slug}`,
    page,
  });
}

/** A page the owner wrote in the admin. */
export default async function OwnPage({ params }: PageProps<"/[locale]/[page]">) {
  const [{ page: slug }, locale] = await Promise.all([params, getLocale()]);
  const page = await getPage(slug);
  if (!page) notFound();

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <EditLink href={`/admin/pages/${page.id}`} label="Edit page" className="mb-4" />
      <h1 className="display max-w-[20ch] text-balance break-words text-4xl sm:text-5xl">
        {localized(locale, page.title_nl, page.title_en)}
      </h1>
      <RichText value={localizedText(locale, page.body_nl, page.body_en)} className="mt-8" />
    </article>
  );
}
