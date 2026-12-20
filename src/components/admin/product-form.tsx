"use client";

import { ExternalLink, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCategory } from "@/actions/catalog";
import { saveProduct } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { type Category, FORM_FIELDS, type Option, type Variant, VARIANTS } from "@/lib/catalog";
import { parsePrice } from "@/lib/format";
import { Field, FormCard, SwitchField } from "./field";
import { ImageUploader } from "./image-uploader";
import { type ListKey, OptionDialog } from "./option-dialog";
import type { ProductFormValues } from "./product-values";
import { runAction } from "./run-action";
import { SaveBar, useUnsavedWarning } from "./save-bar";

const VARIANT_LABELS: Record<Variant, string> = {
  holo: "Holo", "reverse-holo": "Reverse holo", "first-edition": "1st edition", shadowless: "Shadowless",
};
const display = (item: { nl: string; en: string }) => item.en || item.nl;
const count = (text: string) => (/^\d{1,5}$/.test(text.trim()) ? Number(text) : undefined);

/** Where each dropdown list is kept in the form. */
const OPTION_KEYS = {
  type: "typeId", language: "languageId", rarity: "rarityId", condition: "conditionId", sealed_kind: "sealedKindId", grader: "graderId",
} as const;
type OptionList = keyof typeof OPTION_KEYS;

export function ProductForm({
  id,
  slug,
  initial,
  lists: initialLists,
  categories: initialCategories,
}: {
  id: string | null;
  slug?: string;
  initial: ProductFormValues;
  lists: Record<ListKey, Option[]>;
  categories: Category[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [lists, setLists] = useState(initialLists);
  const [categories, setCategories] = useState(initialCategories);
  const [adding, setAdding] = useState<ListKey | "set" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning((dirty || uploading) && !saving);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const toggle = (key: "categoryIds" | "badgeIds" | "variants", item: string, on: boolean) =>
    setValues((current) => ({
      ...current,
      [key]: on ? [...current[key], item] : current[key].filter((i) => i !== item),
    }));

  const fields = FORM_FIELDS[lists.type.find((t) => t.id === values.typeId)?.form ?? "single"];
  const price = parsePrice(values.price);
  const salePrice = parsePrice(values.salePrice);
  const grade = values.grade.trim() ? Number(values.grade.replace(",", ".")) : null;
  const quantity = count(values.quantity);
  const reserved = count(values.reserved);
  const errors = {
    typeId: values.typeId ? null : "Choose a type.",
    name: values.name.trim() ? null : "Enter a name.",
    setId: fields.setRequired && !values.setId ? "Choose a set." : null,
    graderId: fields.grading && !values.graderId ? "Choose the grading company." : null,
    grade:
      fields.grading && (grade === null || !(grade >= 1 && grade <= 10) || grade * 2 !== Math.round(grade * 2))
        ? "Enter a grade from 1 to 10, such as 10 or 9.5."
        : null,
    quantity: quantity === undefined ? "Enter a whole number, such as 1." : null,
    reserved:
      reserved === undefined
        ? "Enter a whole number, such as 0."
        : quantity !== undefined && reserved > quantity
          ? "You cannot reserve more than you have in stock."
          : null,
    price: price === undefined ? "Enter a price such as 75 or 59,95." : null,
    salePrice:
      salePrice === undefined
        ? "Enter a price such as 75 or 59,95."
        : typeof salePrice === "number" && (typeof price !== "number" || salePrice >= price)
          ? "The sale price must be lower than the normal price."
          : null,
  };
  const errorFor = (key: keyof typeof errors) => (showErrors ? errors[key] : null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const firstError = (Object.keys(errors) as (keyof typeof errors)[]).find((key) => errors[key]);
    if (firstError) {
      setShowErrors(true);
      document.getElementById(firstError)?.focus();
      return;
    }
    setSaving(true);
    const sent = values;
    const result = await runAction(
      saveProduct(id, {
        ...sent,
        setId: sent.setId || null,
        languageId: sent.languageId || null,
        rarityId: sent.rarityId || null,
        conditionId: sent.conditionId || null,
        sealedKindId: sent.sealedKindId || null,
        graderId: sent.graderId || null,
        grade: fields.grading ? grade : null,
        quantity: quantity!,
        reserved: reserved!,
        price: price ?? null,
        salePrice: salePrice ?? null,
        images: sent.images.map(({ path, previewPath, width, height }) => ({ path, previewPath, width, height })),
      }),
    );
    if (result) {
      setSaved(sent);
      if (!id) {
        router.replace(`/admin/products/${result.id}`);
        return;
      }
    }
    setSaving(false);
  }

  const addButton = (what: ListKey | "set") => (
    <button
      type="button"
      onClick={() => setAdding(what)}
      className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
    >
      <Plus className="size-4" aria-hidden />
      Add new
    </button>
  );

  const optionField = (list: OptionList, label: string, help: string, error: string | null = null) => {
    const key = OPTION_KEYS[list];
    return (
      <Field id={key} label={label} help={help} error={error} action={addButton(list)}>
        <NativeSelect id={key} value={values[key]} onChange={(e) => set(key, e.target.value)} aria-invalid={!!error} aria-describedby={`${key}-help`}>
          <NativeSelectOption value="">Not set</NativeSelectOption>
          {lists[list].map((option) => (
            <NativeSelectOption key={option.id} value={option.id}>{display(option)}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
    );
  };

  const textField = (
    key: "name" | "cardNumber" | "grade" | "certNumber" | "quantity" | "reserved" | "price" | "salePrice",
    label: string,
    help: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => {
    const error = key in errors ? errorFor(key as keyof typeof errors) : null;
    return (
      <Field id={key} label={label} help={help} error={error}>
        <Input id={key} value={values[key]} onChange={(e) => set(key, e.target.value)} aria-invalid={!!error} aria-describedby={`${key}-help`} {...props} />
      </Field>
    );
  };

  const mains = categories.filter((c) => !c.parentId && !c.rule);
  const withSets = mains.filter((m) => categories.some((c) => c.parentId === m.id));
  const withoutSets = mains.filter((m) => !withSets.includes(m));

  return (
    <>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormCard title="What is it?">
          <fieldset id="typeId" tabIndex={-1}>
            <legend className="sr-only">Type</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {lists.type.map((type) => (
                <label
                  key={type.id}
                  className="grid min-h-13 cursor-pointer place-items-center rounded-lg border px-2 text-center text-sm font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input type="radio" name="type" className="sr-only" checked={values.typeId === type.id} onChange={() => set("typeId", type.id)} />
                  {display(type)}
                </label>
              ))}
            </div>
            {errorFor("typeId") && <p role="alert" className="mt-1.5 text-sm font-medium text-destructive">{errors.typeId}</p>}
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            {textField("name", "Name", fields.card ? "As printed on the card, such as Charizard ex." : "For example Evolving Skies booster box.", { maxLength: 120 })}
            {fields.card && textField("cardNumber", "Card number", "As printed on the card, such as 199/165.", { maxLength: 20, autoCapitalize: "characters", autoCorrect: "off" })}
            <Field
              id="setId"
              label="Set"
              help={fields.setRequired ? "Used for the menu and the filters." : "Optional. Used for the menu and the filters."}
              error={errorFor("setId")}
              action={addButton("set")}
            >
              <NativeSelect
                id="setId"
                value={values.setId}
                onChange={(e) => set("setId", e.target.value)}
                aria-invalid={!!errorFor("setId")}
                aria-describedby="setId-help"
              >
                <NativeSelectOption value="">{fields.setRequired ? "Choose a set" : "No set"}</NativeSelectOption>
                {withSets.map((main) => (
                  <NativeSelectOptGroup key={main.id} label={display(main)}>
                    {categories
                      .filter((c) => c.parentId === main.id)
                      .map((item) => (
                        <NativeSelectOption key={item.id} value={item.id}>{display(item)}</NativeSelectOption>
                      ))}
                  </NativeSelectOptGroup>
                ))}
                {withoutSets.length > 0 && (
                  <NativeSelectOptGroup label="No exact set">
                    {withoutSets.map((main) => (
                      <NativeSelectOption key={main.id} value={main.id}>{display(main)}</NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                )}
              </NativeSelect>
            </Field>
            {optionField("language", "Language", "Shown with a small flag.")}
            {fields.sealedKind && optionField("sealed_kind", "Kind of product", "Booster box, tin and so on.")}
            {fields.card && optionField("rarity", "Rarity", "The symbol next to the card number.")}
          </div>
          {fields.card && (
            <CheckboxGroup
              legend="Version"
              help="Holo cards get a shine on the site."
              empty=""
              items={VARIANTS.map((v) => ({ id: v, nl: VARIANT_LABELS[v], en: "" }))}
              selected={values.variants}
              onToggle={(item, on) => toggle("variants", item, on)}
            />
          )}
        </FormCard>

        <FormCard title="Photos">
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              The first photo is the cover. Add the front and the back, and drag to change the order. Photos are made smaller automatically.
            </p>
            <ImageUploader
              images={values.images}
              onChange={(update) => setValues((current) => ({ ...current, images: update(current.images) }))}
              onBusyChange={setUploading}
            />
          </div>
        </FormCard>

        {fields.grading && (
          <FormCard title="Grading">
            <div className="grid gap-5 sm:grid-cols-2">
              {optionField("grader", "Grading company", "The company on the label.", errorFor("graderId"))}
              {textField("grade", "Grade", "From 1 to 10. Half grades are fine, such as 9.5.", { inputMode: "decimal", maxLength: 4, placeholder: "10" })}
              {textField("certNumber", "Certificate number", "Optional. Shown on the page, so buyers can check it.", { maxLength: 30, autoCorrect: "off" })}
            </div>
          </FormCard>
        )}

        <FormCard title="Price and stock">
          <div className="grid gap-5 sm:grid-cols-2">
            {textField("price", "Price in euros", "Leave empty to show “Price on request”.", { inputMode: "decimal", placeholder: "75" })}
            {textField("salePrice", "Sale price in euros", "Optional. The discount badge is calculated for you.", { inputMode: "decimal" })}
            {textField("quantity", "In stock", "Everything you still have. With 0 it shows as sold.", { inputMode: "numeric", maxLength: 5 })}
            {textField("reserved", "Of which reserved", "Held for a customer. Not counted as sold.", { inputMode: "numeric", maxLength: 5 })}
          </div>
          <SwitchField
            id="featured"
            label="Featured"
            help="Shows this product in the Featured section of the homepage."
            checked={values.featured}
            onChange={(on) => set("featured", on)}
          />
        </FormCard>

        <FormCard title={fields.condition ? "Condition and description" : "Description"}>
          {fields.condition && (
            <div className="grid gap-5 sm:grid-cols-2">{optionField("condition", "Condition", "Shown on the card in the list.")}</div>
          )}
          <Tabs defaultValue="nl">
            <TabsList className="h-11">
              <TabsTrigger value="nl" className="px-5">Dutch</TabsTrigger>
              <TabsTrigger value="en" className="px-5">English</TabsTrigger>
            </TabsList>
            {(["Nl", "En"] as const).map((lang) => (
              <TabsContent key={lang} value={lang.toLowerCase()} className="mt-3 grid gap-5">
                <Field
                  id={`conditionNotes${lang}`}
                  label="Condition notes"
                  help={lang === "Nl" ? "Whitening, scratches, dents in the box. Being honest here saves questions." : "Leave empty to show the Dutch text."}
                >
                  <Textarea id={`conditionNotes${lang}`} rows={2} maxLength={1000} value={values[`conditionNotes${lang}`]} onChange={(e) => set(`conditionNotes${lang}`, e.target.value)} aria-describedby={`conditionNotes${lang}-help`} />
                </Field>
                <Field
                  id={`description${lang}`}
                  label="Description"
                  help={lang === "Nl" ? "Anything else a buyer wants to know." : "Leave empty to show the Dutch text."}
                >
                  <Textarea id={`description${lang}`} rows={5} maxLength={5000} value={values[`description${lang}`]} onChange={(e) => set(`description${lang}`, e.target.value)} aria-describedby={`description${lang}-help`} />
                </Field>
              </TabsContent>
            ))}
          </Tabs>
        </FormCard>

        <FormCard title="Badges and extra categories">
          <CheckboxGroup
            legend="Badges"
            help="New in, sale, grade and reserved badges appear by themselves."
            action={addButton("badge")}
            empty="No badges yet. Add one to use it here."
            items={lists.badge}
            selected={values.badgeIds}
            onToggle={(item, on) => toggle("badgeIds", item, on)}
          />
          <CheckboxGroup
            legend="Extra categories"
            help="The set and its era are already included."
            empty="No extra categories yet. You can make them under Categories."
            items={mains.filter((m) => m.id !== categories.find((c) => c.id === values.setId)?.parentId)}
            selected={values.categoryIds}
            onToggle={(item, on) => toggle("categoryIds", item, on)}
          />
        </FormCard>

        <SaveBar dirty={dirty} saving={saving} busyLabel={uploading ? "Uploading photos..." : undefined}>
          {slug && (
            <Button asChild variant="outline" size="lg">
              <a href={`/nl/cards/${slug}`} target="_blank">
                <ExternalLink aria-hidden />
                Preview
              </a>
            </Button>
          )}
        </SaveBar>
      </form>

      {adding === "set" && (
        <SetDialog
          mains={mains}
          onClose={() => setAdding(null)}
          onSaved={(item) => {
            setCategories((current) => [...current, item]);
            set("setId", item.id);
          }}
        />
      )}
      {adding && adding !== "set" && (
        <OptionDialog
          list={adding}
          onClose={() => setAdding(null)}
          onSaved={(option) => {
            setLists((current) => ({ ...current, [adding]: [...current[adding], option] }));
            if (adding === "badge") toggle("badgeIds", option.id, true);
            else set(OPTION_KEYS[adding], option.id);
          }}
        />
      )}
    </>
  );
}

function CheckboxGroup({
  legend,
  help,
  empty,
  action,
  items,
  selected,
  onToggle,
}: {
  legend: string;
  help: string;
  empty: string;
  action?: React.ReactNode;
  items: { id: string; nl: string; en: string }[];
  selected: string[];
  onToggle: (id: string, on: boolean) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium" aria-hidden>{legend}</span>
        {action}
      </div>
      <p className="mb-1 text-sm text-muted-foreground">{items.length ? help : empty}</p>
      <div className="flex flex-wrap gap-x-6">
        {items.map((item) => (
          <label key={item.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <Checkbox className="size-5" checked={selected.includes(item.id)} onCheckedChange={(on) => onToggle(item.id, on === true)} />
            {display(item)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SetDialog({
  mains,
  onClose,
  onSaved,
}: {
  mains: Category[];
  onClose: () => void;
  onSaved: (set: Category) => void;
}) {
  const [nl, setNl] = useState("");
  const [en, setEn] = useState("");
  const [parentId, setParentId] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    setSaving(true);
    const set = {
      nameNl: nl, nameEn: en, parentId: parentId || null, imagePath: null, rule: null, ruleOptionId: null,
      showInMenu: true, showOnHome: false,
    };
    const result = await runAction(saveCategory(null, set));
    setSaving(false);
    if (!result) return;
    onSaved({
      id: result.id, slug: "", nl: nl.trim(), en: en.trim(), parentId: set.parentId, rule: null,
      ruleOptionId: null, imagePath: null, showInMenu: true, showOnHome: false, position: 999,
    });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Add set</DialogTitle>
            <DialogDescription>It also appears in the menu once it has a product.</DialogDescription>
          </DialogHeader>
          <Field id="set-nl" label="Name" help="For example “Evolving Skies”.">
            <Input id="set-nl" value={nl} onChange={(e) => setNl(e.target.value)} required maxLength={80} autoFocus />
          </Field>
          <Field id="set-en" label="Name in English" help="Only if it is different.">
            <Input id="set-en" value={en} onChange={(e) => setEn(e.target.value)} maxLength={80} />
          </Field>
          <Field id="set-parent" label="Era or series" help="Missing one? Add it under Categories first.">
            <NativeSelect id="set-parent" value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <NativeSelectOption value="">None</NativeSelectOption>
              {mains.map((main) => (
                <NativeSelectOption key={main.id} value={main.id}>{display(main)}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
