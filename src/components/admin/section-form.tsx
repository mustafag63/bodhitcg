"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveContent } from "@/actions/content";
import type { SectionType } from "@/lib/admin-input";
import type { LinkTargets } from "@/lib/link-targets";
import type { SiteLink } from "@/lib/links";
import type { RichNode } from "@/lib/rich-text";
import type { UploadedImage } from "@/lib/upload-images";
import { DeleteContent } from "./delete-content";
import { FormCard } from "./field";
import { LinkPicker } from "./link-picker";
import { RichTextPair } from "./rich-text-pair";
import { runAction } from "./run-action";
import { SaveBar } from "./save-bar";
import { SECTION_INFO } from "./section-info";
import { SingleImage } from "./single-image";
import { TextPair } from "./text-pair";
import { useForm } from "./use-form";

type Shared = {
  title_nl: string; title_en: string; button_nl: string; button_en: string; link: SiteLink; image: UploadedImage | null;
};
export type SectionValues = Shared & { body_nl: RichNode | null; body_en: RichNode | null };
export type SlideValues = Shared & { subtitle_nl: string; subtitle_en: string };

const HOME = "/admin/homepage";

export function SectionForm({ id, type, initial, targets }: { id: string | null; type: SectionType; initial: SectionValues; targets: LinkTargets }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { fields } = SECTION_INFO[type];
  const { values, set, ...form } = useForm(
    initial,
    async ({ image, ...rest }) => {
      const saved = await runAction(
        saveContent("home_sections", id, { ...rest, type, image_path: image?.path ?? null } as Parameters<typeof saveContent<"home_sections">>[2]),
      );
      if (saved && !id) router.replace(HOME);
      return saved;
    },
    busy,
  );

  return (
    <form onSubmit={form.submit} className="grid gap-5">
      <FormCard title="Text">
        <TextPair name="title" label="Title" values={values} onChange={set} maxLength={80} />
        {fields.includes("body") && <RichTextPair nl={values.body_nl} en={values.body_en} onChange={set} onBusyChange={setBusy} />}
      </FormCard>
      {fields.includes("image") && (
        <FormCard title="Picture">
          <SingleImage image={values.image} onChange={(image) => set("image", image)} onBusyChange={setBusy} />
        </FormCard>
      )}
      {fields.includes("button") && <ButtonCard values={values} set={set} targets={targets} />}
      <SaveBar dirty={form.dirty} saving={form.saving} busyLabel={busy ? "Uploading photo..." : undefined}>
        {id && <DeleteContent table="home_sections" id={id} what="section" back={HOME} />}
      </SaveBar>
    </form>
  );
}

export function SlideForm({ id, initial, targets }: { id: string | null; initial: SlideValues; targets: LinkTargets }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { values, set, ...form } = useForm(
    initial,
    async ({ image, ...rest }) => {
      const saved = await runAction(saveContent("hero_slides", id, { ...rest, image_path: image?.path ?? null }));
      if (saved && !id) router.replace(HOME);
      return saved;
    },
    busy,
  );

  return (
    <form onSubmit={form.submit} className="grid gap-5">
      <FormCard title="Picture">
        <p className="text-sm text-muted-foreground">
          A wide photo works best, with the subject on the right. The text is placed on the left.
        </p>
        <SingleImage image={values.image} onChange={(image) => set("image", image)} onBusyChange={setBusy} />
      </FormCard>
      <FormCard title="Text">
        <TextPair name="title" label="Title" values={values} onChange={set} maxLength={80} />
        <TextPair name="subtitle" label="Line below the title" values={values} onChange={set} maxLength={160} />
      </FormCard>
      <ButtonCard values={values} set={set} targets={targets} />
      <SaveBar dirty={form.dirty} saving={form.saving} busyLabel={busy ? "Uploading photo..." : undefined}>
        {id && <DeleteContent table="hero_slides" id={id} what="slide" back={HOME} />}
      </SaveBar>
    </form>
  );
}

function ButtonCard({
  values,
  set,
  targets,
}: {
  values: Pick<Shared, "button_nl" | "button_en" | "link">;
  set: ((key: "button_nl" | "button_en", value: string) => void) & ((key: "link", value: SiteLink) => void);
  targets: LinkTargets;
}) {
  return (
    <FormCard title="Button">
      <p className="text-sm text-muted-foreground">The button shows when it has both a text and something to open.</p>
      <TextPair name="button" label="Button text" values={values} onChange={set} maxLength={40} />
      <LinkPicker value={values.link} onChange={(link) => set("link", link)} targets={targets} />
    </FormCard>
  );
}
