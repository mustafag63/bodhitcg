"use client";

import { Plus, X } from "lucide-react";
import { saveSettings } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, SwitchField } from "./field";
import { runAction } from "./run-action";
import { SaveBar } from "./save-bar";
import { TextPair } from "./text-pair";
import { useForm } from "./use-form";

type Values = {
  footer_contact_nl: string; footer_contact_en: string; copyright_nl: string; copyright_en: string;
  disclaimer_nl: string; disclaimer_en: string; social_links: { name: string; url: string }[];
  show_admin_link: boolean;
};

export function FooterForm({ initial }: { initial: Values }) {
  const { values, set, submit, dirty, saving } = useForm<Values>(initial, (v) =>
    runAction(
      saveSettings({
        ...v,
        // Typing "tiktok.com/@name" is enough.
        social_links: v.social_links.map(({ name, url }) => ({ name, url: /^https?:/i.test(url.trim()) ? url.trim() : `https://${url.trim()}` })),
      }),
    ),
  );
  const links = values.social_links;
  const change = (index: number, part: Partial<(typeof links)[number]>) =>
    set("social_links", links.map((link, i) => (i === index ? { ...link, ...part } : link)));

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <FormCard title="Contact block">
        <p className="text-sm text-muted-foreground">
          WhatsApp, Instagram and email come from the Contact screen. Here you can add a short text and other channels.
        </p>
        <TextPair name="footer_contact" label="Text" help="For example your opening hours or Chamber of Commerce number." values={values} onChange={set} maxLength={500} rows={3} />
        <div className="grid gap-3">
          <h3 className="text-sm font-medium">Other channels</h3>
          {links.map((link, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[12rem_1fr_auto]">
              <Input aria-label={`Name of channel ${i + 1}`} placeholder="TikTok" maxLength={30} value={link.name} onChange={(e) => change(i, { name: e.target.value })} />
              <Input aria-label={`Web address of channel ${i + 1}`} placeholder="https://www.tiktok.com/@yourname" inputMode="url" autoCapitalize="none" autoCorrect="off" className="max-sm:order-last max-sm:col-span-2" value={link.url} onChange={(e) => change(i, { url: e.target.value })} />
              <Button type="button" variant="ghost" size="icon" className="text-destructive" aria-label={`Remove channel ${i + 1}`} onClick={() => set("social_links", links.filter((_, n) => n !== i))}>
                <X aria-hidden />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" className="justify-self-start" disabled={links.length >= 10} onClick={() => set("social_links", [...links, { name: "", url: "" }])}>
            <Plus aria-hidden />Add channel
          </Button>
        </div>
      </FormCard>
      <FormCard title="Bottom lines">
        <TextPair name="copyright" label="Copyright" help="{year} becomes the current year." values={values} onChange={set} maxLength={160} />
        <TextPair name="disclaimer" label="Disclaimer" help="Makes clear that you are an independent seller. Leave empty to hide it." values={values} onChange={set} maxLength={400} rows={3} />
        <SwitchField id="show_admin_link" label="Show “Sign in” in the footer" help="A small link after the copyright line that opens this login. While you are logged in, you see the admin bar instead." checked={values.show_admin_link} onChange={(on) => set("show_admin_link", on)} />
      </FormCard>
      <SaveBar dirty={dirty} saving={saving} />
    </form>
  );
}
