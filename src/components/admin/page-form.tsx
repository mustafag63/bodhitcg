"use client";

import { ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveContent } from "@/actions/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RichNode } from "@/lib/rich-text";
import { slugify } from "@/lib/slug";
import type { UploadedImage } from "@/lib/upload-images";
import { DeleteContent } from "./delete-content";
import { Field, FormCard } from "./field";
import { RichTextPair } from "./rich-text-pair";
import { runAction } from "./run-action";
import { SaveBar } from "./save-bar";
import { SingleImage } from "./single-image";
import { TextPair } from "./text-pair";
import { useForm } from "./use-form";

export type PageValues = {
  title_nl: string; title_en: string; slug: string; body_nl: RichNode | null; body_en: RichNode | null;
  meta_title_nl: string; meta_title_en: string; meta_description_nl: string; meta_description_en: string;
  image: UploadedImage | null;
};

/** "system" is for the homepage and the overview: their content comes from elsewhere. */
export function PageForm({ id, system, initial }: { id: string | null; system: "home" | "cards" | null; initial: PageValues }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { values, set, ...form } = useForm(
    initial,
    async ({ image, ...rest }) => {
      const values = {
        ...rest,
        // The address of a built-in page never changes. The server keeps it as it is.
        slug: system ? "built-in" : rest.slug || slugify(rest.title_en || rest.title_nl),
        og_image_path: image?.path ?? null,
      };
      const saved = await runAction(saveContent("pages", id, values));
      if (saved && !id) router.replace(`/admin/pages/${saved.id}`);
      return saved;
    },
    busy,
  );
  const path = system === "home" ? "" : `/${initial.slug}`;

  return (
    <form onSubmit={form.submit} className="grid gap-5">
      <FormCard title={system ? "Title" : "Page"}>
        <TextPair name="title" label="Title" values={values} onChange={set} maxLength={80} required />
        {!system && (
          <>
            <Field id="slug" label="Web address" help={id ? "Changing this breaks links you already shared." : "Leave empty to make it from the title."}>
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">/nl/</span>
                <Input id="slug" autoCapitalize="none" autoCorrect="off" maxLength={60} placeholder={slugify(values.title_en || values.title_nl) || "about-us"} value={values.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} aria-describedby="slug-help" />
              </div>
            </Field>
            <RichTextPair nl={values.body_nl} en={values.body_en} onChange={set} onBusyChange={setBusy} />
          </>
        )}
      </FormCard>
      <FormCard title="Google and shared links">
        <p className="text-sm text-muted-foreground">Optional. This is what people see in search results and when the link is shared.</p>
        <TextPair name="meta_title" label="Title for Google" help="Leave empty to use the normal title." values={values} onChange={set} maxLength={70} />
        <TextPair name="meta_description" label="Description" help="One or two sentences." values={values} onChange={set} maxLength={200} rows={3} />
        <div>
          <h3 className="mb-2 text-sm font-medium">Picture for shared links</h3>
          <SingleImage image={values.image} onChange={(image) => set("image", image)} onBusyChange={setBusy} />
          <p className="mt-1.5 text-sm text-muted-foreground">Without one, the standard picture from Branding is used.</p>
        </div>
      </FormCard>
      <SaveBar dirty={form.dirty} saving={form.saving} busyLabel={busy ? "Uploading photo..." : undefined}>
        {id && !system && <DeleteContent table="pages" id={id} what="page" back="/admin/pages" />}
        {id && (
          <Button asChild variant="outline" size="lg">
            <a href={`/nl${path}`} target="_blank"><ExternalLink aria-hidden />Preview</a>
          </Button>
        )}
      </SaveBar>
    </form>
  );
}
