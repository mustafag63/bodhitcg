"use client";

import { ExternalLink, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCategory } from "@/actions/catalog";
import { saveJersey } from "@/actions/jerseys";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Category, Option, Status } from "@/lib/catalog";
import { parsePrice } from "@/lib/format";
import { Field, FormCard, SwitchField } from "./field";
import { ImageUploader } from "./image-uploader";
import type { JerseyFormValues } from "./jersey-values";
import { type ListKey, OptionDialog } from "./option-dialog";
import { runAction } from "./run-action";
import { SaveBar, useUnsavedWarning } from "./save-bar";

const STATUS_LABELS: Record<Status, string> = { available: "Available", reserved: "Reserved", sold: "Sold" };
const display = (item: { nl: string; en: string }) => item.en || item.nl;

export function JerseyForm({
  id,
  slug,
  initial,
  lists: initialLists,
  categories: initialCategories,
}: {
  id: string | null;
  slug?: string;
  initial: JerseyFormValues;
  lists: Record<ListKey, Option[]>;
  categories: Category[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [lists, setLists] = useState(initialLists);
  const [categories, setCategories] = useState(initialCategories);
  const [adding, setAdding] = useState<ListKey | "club" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning((dirty || uploading) && !saving);

  const set = <K extends keyof JerseyFormValues>(key: K, value: JerseyFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const toggle = (key: "categoryIds" | "badgeIds", item: string, on: boolean) =>
    setValues((current) => ({
      ...current,
      [key]: on ? [...current[key], item] : current[key].filter((i) => i !== item),
    }));

  const price = parsePrice(values.price);
  const salePrice = parsePrice(values.salePrice);
  const errors = {
    clubId: values.clubId ? null : "Choose a club.",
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
      saveJersey(id, {
        ...sent,
        typeId: sent.typeId || null,
        seasonId: sent.seasonId || null,
        conditionId: sent.conditionId || null,
        sizeId: sent.sizeId || null,
        price: price ?? null,
        salePrice: salePrice ?? null,
        images: sent.images.map(({ path, previewPath, width, height }) => ({ path, previewPath, width, height })),
      }),
    );
    if (result) {
      setSaved(sent);
      if (!id) {
        router.replace(`/admin/jerseys/${result.id}`);
        return;
      }
    }
    setSaving(false);
  }

  const addButton = (what: ListKey | "club") => (
    <button
      type="button"
      onClick={() => setAdding(what)}
      className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
    >
      <Plus className="size-4" aria-hidden />
      Add new
    </button>
  );

  const optionField = (
    key: "typeId" | "seasonId" | "conditionId" | "sizeId",
    list: ListKey,
    label: string,
    help: string,
  ) => (
    <Field id={key} label={label} help={help} action={addButton(list)}>
      <NativeSelect id={key} value={values[key]} onChange={(e) => set(key, e.target.value)} aria-describedby={`${key}-help`}>
        <NativeSelectOption value="">Not set</NativeSelectOption>
        {lists[list].map((option) => (
          <NativeSelectOption key={option.id} value={option.id}>
            {display(option)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );

  const mains = categories.filter((c) => !c.parentId && !c.rule);
  const withClubs = mains.filter((m) => categories.some((c) => c.parentId === m.id));
  const withoutClubs = mains.filter((m) => !withClubs.includes(m));

  return (
    <>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormCard title="Photos">
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              The first photo is the cover. Drag photos to change the order. They are made smaller automatically.
            </p>
            <ImageUploader
              images={values.images}
              onChange={(update) => setValues((current) => ({ ...current, images: update(current.images) }))}
              onBusyChange={setUploading}
            />
          </div>
        </FormCard>

        <FormCard title="Jersey">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="clubId"
              label="Club or national team"
              help="Used for the name, the menu and the filters."
              error={errorFor("clubId")}
              action={addButton("club")}
            >
              <NativeSelect
                id="clubId"
                value={values.clubId}
                onChange={(e) => set("clubId", e.target.value)}
                aria-invalid={!!errorFor("clubId")}
                aria-describedby="clubId-help"
              >
                <NativeSelectOption value="">Choose a club</NativeSelectOption>
                {withClubs.map((main) => (
                  <NativeSelectOptGroup key={main.id} label={display(main)}>
                    {categories
                      .filter((c) => c.parentId === main.id)
                      .map((club) => (
                        <NativeSelectOption key={club.id} value={club.id}>
                          {display(club)}
                        </NativeSelectOption>
                      ))}
                  </NativeSelectOptGroup>
                ))}
                {withoutClubs.length > 0 && (
                  <NativeSelectOptGroup label="Other">
                    {withoutClubs.map((main) => (
                      <NativeSelectOption key={main.id} value={main.id}>
                        {display(main)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                )}
              </NativeSelect>
            </Field>
            {optionField("seasonId", "season", "Season", "The season the jersey was worn.")}
            {optionField("typeId", "type", "Type", "Home, away, third and so on.")}
            {optionField("sizeId", "size", "Size", "The size on the label.")}
            <Field id="playerName" label="Player name" help="Only if it is printed on the jersey.">
              <Input id="playerName" value={values.playerName} maxLength={60} onChange={(e) => set("playerName", e.target.value)} aria-describedby="playerName-help" />
            </Field>
            <Field id="playerNumber" label="Player number" help="Only if it is printed on the jersey.">
              <Input id="playerNumber" value={values.playerNumber} maxLength={5} inputMode="numeric" onChange={(e) => set("playerNumber", e.target.value)} aria-describedby="playerNumber-help" />
            </Field>
          </div>
          <SwitchField
            id="isRetro"
            label="Retro"
            help="Shows the RETRO badge and adds it to the Retro page."
            checked={values.isRetro}
            onChange={(on) => set("isRetro", on)}
          />
        </FormCard>

        <FormCard title="Price and status">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="price" label="Price in euros" help="Leave empty to show “Price on request”." error={errorFor("price")}>
              <Input id="price" value={values.price} inputMode="decimal" placeholder="75" onChange={(e) => set("price", e.target.value)} aria-invalid={!!errorFor("price")} aria-describedby="price-help" />
            </Field>
            <Field id="salePrice" label="Sale price in euros" help="Optional. The discount badge is calculated for you." error={errorFor("salePrice")}>
              <Input id="salePrice" value={values.salePrice} inputMode="decimal" onChange={(e) => set("salePrice", e.target.value)} aria-invalid={!!errorFor("salePrice")} aria-describedby="salePrice-help" />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Status</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
              {(Object.keys(STATUS_LABELS) as Status[]).map((status) => (
                <label
                  key={status}
                  className="grid min-h-11 cursor-pointer place-items-center rounded-md text-sm font-medium has-checked:bg-card has-checked:font-bold has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input type="radio" name="status" className="sr-only" checked={values.status === status} onChange={() => set("status", status)} />
                  {STATUS_LABELS[status]}
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">Sold jerseys stay on the site, greyed out.</p>
          </fieldset>
          <SwitchField
            id="featured"
            label="Featured"
            help="Shows this jersey in the Featured section of the homepage."
            checked={values.featured}
            onChange={(on) => set("featured", on)}
          />
        </FormCard>

        <FormCard title="Condition and description">
          <div className="grid gap-5 sm:grid-cols-2">
            {optionField("conditionId", "condition", "Condition", "Shown as a badge on the jersey.")}
          </div>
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
                  help={lang === "Nl" ? "Stains, loose threads, worn print. Being honest here saves questions." : "Leave empty to show the Dutch text."}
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
            help="New in, sale, retro and condition badges appear by themselves."
            action={addButton("badge")}
            empty="No badges yet. Add one to use it here."
            items={lists.badge}
            selected={values.badgeIds}
            onToggle={(item, on) => toggle("badgeIds", item, on)}
          />
          <CheckboxGroup
            legend="Extra categories"
            help="The club and its league are already included."
            empty="No extra categories yet. You can make them under Categories."
            items={mains.filter((m) => m.id !== categories.find((c) => c.id === values.clubId)?.parentId)}
            selected={values.categoryIds}
            onToggle={(item, on) => toggle("categoryIds", item, on)}
          />
        </FormCard>

        <SaveBar dirty={dirty} saving={saving} busyLabel={uploading ? "Uploading photos..." : undefined}>
          {slug && (
            <Button asChild variant="outline" size="lg">
              <a href={`/nl/jerseys/${slug}`} target="_blank">
                <ExternalLink aria-hidden />
                Preview
              </a>
            </Button>
          )}
        </SaveBar>
      </form>

      {adding === "club" && (
        <ClubDialog
          mains={mains}
          onClose={() => setAdding(null)}
          onSaved={(club) => {
            setCategories((current) => [...current, club]);
            set("clubId", club.id);
          }}
        />
      )}
      {adding && adding !== "club" && (
        <OptionDialog
          list={adding}
          onClose={() => setAdding(null)}
          onSaved={(option) => {
            setLists((current) => ({
              ...current,
              [adding]: adding === "season" ? [option, ...current[adding]] : [...current[adding], option],
            }));
            if (adding === "badge") toggle("badgeIds", option.id, true);
            else set(`${adding}Id`, option.id);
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

function ClubDialog({
  mains,
  onClose,
  onSaved,
}: {
  mains: Category[];
  onClose: () => void;
  onSaved: (club: Category) => void;
}) {
  const [nl, setNl] = useState("");
  const [en, setEn] = useState("");
  const [parentId, setParentId] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    setSaving(true);
    const club = {
      nameNl: nl, nameEn: en, parentId: parentId || null, imagePath: null, rule: null, ruleOptionId: null,
      showInMenu: true, showOnHome: false,
    };
    const result = await runAction(saveCategory(null, club));
    setSaving(false);
    if (!result) return;
    onSaved({
      id: result.id, slug: "", nl: nl.trim(), en: en.trim(), parentId: club.parentId, rule: null,
      ruleOptionId: null, imagePath: null, showInMenu: true, showOnHome: false, position: 999,
    });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Add club or national team</DialogTitle>
            <DialogDescription>It also appears in the menu once it has a jersey.</DialogDescription>
          </DialogHeader>
          <Field id="club-nl" label="Name" help="For example “Ajax” or “Nederland”.">
            <Input id="club-nl" value={nl} onChange={(e) => setNl(e.target.value)} required maxLength={80} autoFocus />
          </Field>
          <Field id="club-en" label="Name in English" help="Only if it is different, such as “Netherlands”.">
            <Input id="club-en" value={en} onChange={(e) => setEn(e.target.value)} maxLength={80} />
          </Field>
          <Field id="club-parent" label="League or country" help="Missing one? Add it under Categories first.">
            <NativeSelect id="club-parent" value={parentId} onChange={(e) => setParentId(e.target.value)}>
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
