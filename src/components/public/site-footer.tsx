import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { localized } from "@/lib/format";
import { resolveLink } from "@/lib/links";
import { getNow, getSite } from "@/lib/site-data";
import { EditLink, SignInLink } from "./editor";
import { Logo } from "./logo";

const socialLinks = z.array(z.object({ name: z.string().min(1), url: z.url({ protocol: /^https?$/ }) }));

export async function SiteFooter() {
  const [locale, t, site, now] = await Promise.all([
    getLocale(), getTranslations("Footer"), getSite(), getNow(),
  ]);
  const { settings } = site;

  const columns = site.footer
    .map((column) => ({
      id: column.id,
      title: localized(locale, column.title_nl, column.title_en),
      links: column.links.flatMap((item) => {
        const link = resolveLink(item.link, site);
        return link ? [{ id: item.id, label: localized(locale, item.label_nl, item.label_en), ...link }] : [];
      }),
    }))
    .filter((column) => column.links.length > 0);

  const parsedSocials = socialLinks.safeParse(settings.social_links);
  const contact = [
    settings.whatsapp_number && { label: "WhatsApp", href: `https://wa.me/${settings.whatsapp_number}` },
    settings.instagram_handle && { label: "Instagram", href: `https://www.instagram.com/${settings.instagram_handle}/` },
    settings.email && { label: settings.email, href: `mailto:${settings.email}` },
    ...(parsedSocials.success ? parsedSocials.data.map((s) => ({ label: s.name, href: s.url })) : []),
  ].filter((item) => !!item);
  const note = localized(locale, settings.footer_contact_nl, settings.footer_contact_en);
  const copyright = localized(locale, settings.copyright_nl, settings.copyright_en)
    .replaceAll("{year}", String(new Date(now).getFullYear()));
  const disclaimer = localized(locale, settings.disclaimer_nl, settings.disclaimer_en);
  const link = "inline-flex min-h-11 items-center text-muted hover:text-snow hover:underline";

  return (
    <footer className="border-t border-line bg-panel">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="display text-2xl"><Logo settings={settings} /></p>
          <EditLink href="/admin/footer" label="Edit footer" />
        </div>
        <div className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => (
            <div key={column.id}>
              {column.title && <h2 className="font-bold">{column.title}</h2>}
              <ul>
                {column.links.map((item) => (
                  <li key={item.id}>
                    {item.external ? (
                      <a href={item.href} target="_blank" rel="noopener" className={link}>{item.label}</a>
                    ) : (
                      <Link href={item.href} className={link}>{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {(contact.length > 0 || note) && (
            <div>
              <h2 className="font-bold">{t("contact")}</h2>
              <ul>
                {contact.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} target="_blank" rel="noopener" className={link}>{item.label}</a>
                  </li>
                ))}
              </ul>
              {note && <p className="mt-2 whitespace-pre-line text-muted">{note}</p>}
            </div>
          )}
        </div>
        {(copyright || disclaimer || settings.show_admin_link) && (
          <div className="mt-10 grid gap-1 text-sm text-muted">
            <div className="flex flex-wrap items-center gap-x-5">
              {copyright && <p>{copyright}</p>}
              {settings.show_admin_link && <SignInLink label={t("signIn")} />}
            </div>
            {disclaimer && <p className="max-w-prose">{disclaimer}</p>}
          </div>
        )}
      </div>
    </footer>
  );
}
