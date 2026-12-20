import type { Metadata } from "next";
import { ContactForm } from "@/components/admin/contact-form";
import { Fresh } from "@/components/admin/fresh";
import { PageHeader } from "@/components/admin/page-header";
import { authorizedDb } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const db = await authorizedDb();
  const { data: s, error } = await db.from("site_settings").select("*").single();
  if (error) throw error;

  return (
    <>
      <PageHeader title="Contact" help="Fill in at least one, so customers can ask about a product." />
      <Fresh version={s.updated_at}>
        <ContactForm
          initial={{
            whatsapp: s.whatsapp_number && `+${s.whatsapp_number}`,
            instagram: s.instagram_handle,
            email: s.email,
            messageNl: s.message_template_nl,
            messageEn: s.message_template_en,
          }}
        />
      </Fresh>
    </>
  );
}
