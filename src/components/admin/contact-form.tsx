"use client";

import { useState } from "react";
import { saveContact } from "@/actions/settings";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ContactInput } from "@/lib/admin-input";
import { fillTemplate } from "@/lib/contact";
import { Field, FormCard } from "./field";
import { runAction } from "./run-action";
import { SaveBar, useUnsavedWarning } from "./save-bar";

const EXAMPLE = { product: "Charizard ex 199/165 (151)", url: "https://.../charizard-ex-199-165-151" };

export function ContactForm({ initial }: { initial: ContactInput }) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning(dirty && !saving);
  const set = (key: keyof ContactInput) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        if (await runAction(saveContact(values))) setSaved(values);
        setSaving(false);
      }}
    >
      <FormCard title="How customers reach you">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="whatsapp" label="WhatsApp number" help="For example 06 12345678. Leave empty to hide the WhatsApp button.">
            <Input id="whatsapp" type="tel" value={values.whatsapp} onChange={set("whatsapp")} aria-describedby="whatsapp-help" />
          </Field>
          <Field id="instagram" label="Instagram name" help="For example bodhitcg. Leave empty to hide the Instagram button.">
            <Input id="instagram" autoCapitalize="none" autoCorrect="off" value={values.instagram} onChange={set("instagram")} aria-describedby="instagram-help" />
          </Field>
          <Field id="email" label="Email" help="Optional. Shown at the bottom of every page.">
            <Input id="email" type="email" value={values.email} onChange={set("email")} aria-describedby="email-help" />
          </Field>
        </div>
      </FormCard>
      <FormCard title="Prepared message">
        <p className="text-sm text-muted-foreground">
          Customers send this when they tap a contact button. {"{product}"} becomes the name of the product and {"{url}"} the link to it.
        </p>
        {(["Nl", "En"] as const).map((lang) => (
          <Field key={lang} id={`message${lang}`} label={lang === "Nl" ? "Message in Dutch" : "Message in English"} help={lang === "Nl" ? "Used on the Dutch site." : "Leave empty to use the Dutch message."}>
            <Textarea id={`message${lang}`} rows={4} maxLength={500} value={values[`message${lang}`]} onChange={set(`message${lang}`)} aria-describedby={`message${lang}-help`} />
          </Field>
        ))}
        <div>
          <h3 className="text-sm font-medium">Example</h3>
          <p className="mt-1 whitespace-pre-line break-words rounded-lg bg-muted p-3 text-sm">{fillTemplate(values.messageNl, EXAMPLE)}</p>
        </div>
      </FormCard>
      <SaveBar dirty={dirty} saving={saving} />
    </form>
  );
}
