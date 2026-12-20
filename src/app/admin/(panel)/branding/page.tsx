import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import { BrandingForm } from "@/components/admin/branding-form";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";
import { storedImage } from "@/lib/stored-image";
import type { DisplayFont } from "@/lib/theme";

export const instant = false;
export const metadata: Metadata = { title: "Branding" };

export default async function BrandingPage() {
  const db = await authorizedDb();
  const { data: s, error } = await db.from("site_settings").select("*").single();
  if (error) throw error;

  return (
    <div className={fontVariables}>
      <PageHeader title="Branding" help="Your name, logo, color and font. The example changes while you choose." />
      <Fresh version={s.updated_at}>
        <BrandingForm
          initial={{
            site_name: s.site_name, accent_color: s.accent_color, display_font: s.display_font as DisplayFont,
            new_in_days: String(s.new_in_days), logo: storedImage(s.logo_path), favicon: storedImage(s.favicon_path),
            share: storedImage(s.default_og_image_path),
          }}
        />
      </Fresh>
    </div>
  );
}
