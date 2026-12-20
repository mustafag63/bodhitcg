"use client";

import { ExternalLink, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCategory, trashCategory } from "@/actions/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { CategoryInput } from "@/lib/admin-input";
import type { Category, Option } from "@/lib/catalog";
import type { UploadedImage } from "@/lib/upload-images";
import { ConfirmDialog } from "./confirm-dialog";
import { Field, FormCard, SwitchField } from "./field";
import { ImageUploader } from "./image-uploader";
import { runAction } from "./run-action";
import { SaveBar, useUnsavedWarning } from "./save-bar";

type Values = Omit<CategoryInput, "imagePath"> & { image: UploadedImage | null };

export function CategoryForm({
  id,
  slug,
  initial,
  mains,
  ruleOptions,
  hasChildren,
}: {
  id: string | null;
  slug?: string;
  initial: Values;
  mains: Category[];
  ruleOptions: { type: Option[]; language: Option[] };
  hasChildren: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning((dirty || uploading) && !saving);

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { image, ...rest } = values;
    const result = await runAction(saveCategory(id, { ...rest, imagePath: image?.path ?? null }));
    if (result) {
      setSaved(values);
      if (!id) {
        router.replace("/admin/categories");
        return;
      }
    }
    setSaving(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <FormCard title="Name and place">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="nameNl" label="Name in Dutch" help="Shown on the Dutch site.">
            <Input id="nameNl" required maxLength={80} value={values.nameNl} onChange={(e) => set("nameNl", e.target.value)} aria-describedby="nameNl-help" />
          </Field>
          <Field id="nameEn" label="Name in English" help="Leave empty to use the Dutch name.">
            <Input id="nameEn" maxLength={80} value={values.nameEn} onChange={(e) => set("nameEn", e.target.value)} aria-describedby="nameEn-help" />
          </Field>
          <Field
            id="parentId"
            label="Under"
            help={hasChildren ? "This category has subcategories, so it stays a main category." : "Put a set under its era or series."}
          >
            <NativeSelect
              id="parentId"
              value={values.parentId ?? ""}
              disabled={hasChildren}
              onChange={(e) => set("parentId", e.target.value || null)}
              aria-describedby="parentId-help"
            >
              <NativeSelectOption value="">Nothing, this is a main category</NativeSelectOption>
              {mains.filter((m) => m.id !== id && !m.rule).map((m) => (
                <NativeSelectOption key={m.id} value={m.id}>{m.en || m.nl}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field id="rule" label="Which products" help="Automatic categories always stay up to date.">
            <NativeSelect
              id="rule"
              value={values.rule ?? ""}
              onChange={(e) =>
                setValues((current) => ({ ...current, rule: (e.target.value || null) as Values["rule"], ruleOptionId: null }))
              }
              aria-describedby="rule-help"
            >
              <NativeSelectOption value="">The ones I choose</NativeSelectOption>
              <NativeSelectOption value="new_in">Automatic: new products</NativeSelectOption>
              <NativeSelectOption value="sale">Automatic: products on sale</NativeSelectOption>
              <NativeSelectOption value="type">Automatic: one product type</NativeSelectOption>
              <NativeSelectOption value="language">Automatic: one language</NativeSelectOption>
            </NativeSelect>
          </Field>
          {(values.rule === "type" || values.rule === "language") && (
            <Field
              id="ruleOptionId"
              label={values.rule === "type" ? "Product type" : "Language"}
              help="Every product with this choice is included."
            >
              <NativeSelect id="ruleOptionId" required value={values.ruleOptionId ?? ""} onChange={(e) => set("ruleOptionId", e.target.value || null)}>
                <NativeSelectOption value="">Choose one</NativeSelectOption>
                {ruleOptions[values.rule].map((o) => (
                  <NativeSelectOption key={o.id} value={o.id}>{o.en || o.nl}</NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          )}
        </div>
      </FormCard>

      <FormCard title="Where it shows">
        <SwitchField id="showInMenu" label="Show in menu" help="Lists it under Sets once it has products." checked={values.showInMenu} onChange={(on) => set("showInMenu", on)} />
        <SwitchField id="showOnHome" label="Show on homepage" help="Adds a tile to the categories on the homepage." checked={values.showOnHome} onChange={(on) => set("showOnHome", on)} />
        <div>
          <h3 className="text-sm font-medium">Image</h3>
          <p className="mb-3 text-sm text-muted-foreground">Used on the homepage tile. Without one, the tile shows the name on a plain color.</p>
          <div className="max-w-xs">
            <ImageUploader
              single
              images={values.image ? [values.image] : []}
              onChange={(update) =>
                setValues((current) => ({ ...current, image: update(current.image ? [current.image] : [])[0] ?? null }))
              }
              onBusyChange={setUploading}
            />
          </div>
        </div>
      </FormCard>

      <SaveBar dirty={dirty} saving={saving} busyLabel={uploading ? "Uploading image..." : undefined}>
        {id && (
          <>
            <Button type="button" variant="outline" size="lg" className="text-destructive" aria-label="Delete category" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              <span className="max-sm:hidden">Delete</span>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href={`/nl/cards?category=${slug}`} target="_blank"><ExternalLink aria-hidden />Preview</a>
            </Button>
          </>
        )}
      </SaveBar>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete this category?"
        description="The products themselves stay. You can restore the category from the trash for 30 days."
        action="Move to trash"
        onConfirm={async () => {
          if (id && (await runAction(trashCategory(id), "Moved to trash ✓"))) {
            setSaved(values);
            router.replace("/admin/categories");
          }
        }}
      />
    </form>
  );
}
