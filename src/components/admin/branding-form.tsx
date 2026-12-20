"use client";

import { useState } from "react";
import { saveSettings } from "@/actions/settings";
import { Input } from "@/components/ui/input";
import { DISPLAY_FONTS, type DisplayFont, themeToCssVars } from "@/lib/theme";
import type { UploadedImage } from "@/lib/upload-images";
import { Field, FormCard } from "./field";
import { runAction } from "./run-action";
import { SaveBar } from "./save-bar";
import { SingleImage } from "./single-image";
import { useForm } from "./use-form";

type Values = {
  site_name: string; accent_color: string; display_font: DisplayFont; new_in_days: string;
  logo: UploadedImage | null; favicon: UploadedImage | null; share: UploadedImage | null;
};

const FONT_NAMES: Record<DisplayFont, string> = { archivo: "Wide and bold", bricolage: "Friendly", bebas: "Tall and narrow" };
const PRESETS = [
  ["#ffd60a", "Yellow"], ["#ff8a3d", "Orange"], ["#ff5d8f", "Pink"], ["#b78bff", "Purple"], ["#4cc9f0", "Blue"], ["#5ee6a8", "Green"],
];

export function BrandingForm({ initial }: { initial: Values }) {
  const [busy, setBusy] = useState(false);
  const { values, set, submit, dirty, saving } = useForm<Values>(
    initial,
    (v) =>
      runAction(
        saveSettings({
          site_name: v.site_name,
          accent_color: v.accent_color,
          display_font: v.display_font,
          new_in_days: Number(v.new_in_days),
          logo_path: v.logo?.path ?? null,
          favicon_path: v.favicon?.path ?? null,
          default_og_image_path: v.share?.path ?? null,
        }),
      ),
    busy,
  );
  const css = themeToCssVars({ accent: values.accent_color, displayFont: values.display_font });
  const heading = { fontFamily: "var(--display-font)", fontWeight: "var(--display-weight)", fontStretch: "var(--display-stretch)" };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <section aria-label="Example" style={css} className="overflow-hidden rounded-xl bg-ink text-white">
        <div className="flex h-14 items-center border-b border-white/15 px-4">
          {values.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- a preview of the upload
            <img src={values.logo.url} alt={values.site_name} className="h-8 w-auto" />
          ) : (
            <span style={heading}>{values.site_name}</span>
          )}
        </div>
        <div className="grid justify-items-start gap-3 p-4 sm:p-6">
          <p className="text-3xl leading-tight" style={heading}>Nieuw binnen</p>
          <p className="text-sm text-white/75">This is how your headings and buttons will look.</p>
          <span className="rounded-lg px-5 py-2.5 font-bold" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>Bekijk alle kaarten</span>
        </div>
      </section>

      <FormCard title="Name and logo">
        <Field id="site_name" label="Name of the site" help="Shown when there is no logo, and in Google.">
          <Input id="site_name" required maxLength={40} value={values.site_name} onChange={(e) => set("site_name", e.target.value)} aria-describedby="site_name-help" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium">Logo</h3>
            <p className="mb-2 text-sm text-muted-foreground">Shown on a dark background. A PNG without background works best.</p>
            <SingleImage transparent image={values.logo} onChange={(image) => set("logo", image)} onBusyChange={setBusy} />
          </div>
          <div>
            <h3 className="text-sm font-medium">Browser icon</h3>
            <p className="mb-2 text-sm text-muted-foreground">The small square picture in the browser tab.</p>
            <SingleImage transparent image={values.favicon} onChange={(image) => set("favicon", image)} onBusyChange={setBusy} />
          </div>
        </div>
      </FormCard>

      <FormCard title="Look">
        <fieldset>
          <legend className="text-sm font-medium">Color of buttons and highlights</legend>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PRESETS.map(([color, name]) => (
              <button
                key={color}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={values.accent_color.toLowerCase() === color}
                onClick={() => set("accent_color", color)}
                className="size-11 rounded-full border-2 border-white ring-1 ring-input aria-pressed:ring-3 aria-pressed:ring-ink"
                style={{ background: color }}
              />
            ))}
            <label className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm font-medium">
              <input type="color" value={values.accent_color} onChange={(e) => set("accent_color", e.target.value)} className="h-10 w-12 cursor-pointer rounded border bg-card p-1" />
              Other color
            </label>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">The text on it turns dark or light by itself, so it stays readable.</p>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">Heading font</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {(Object.keys(DISPLAY_FONTS) as DisplayFont[]).map((font) => (
              <label key={font} className="grid min-h-16 cursor-pointer place-items-center rounded-lg border px-3 text-xl has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="font" className="sr-only" checked={values.display_font === font} onChange={() => set("display_font", font)} />
                <span style={{ fontFamily: DISPLAY_FONTS[font].family, fontWeight: DISPLAY_FONTS[font].weight, fontStretch: DISPLAY_FONTS[font].stretch }}>
                  {FONT_NAMES[font]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </FormCard>

      <FormCard title="Other">
        <Field id="new_in_days" label="Days a product counts as new" help="After this, the “New in” badge disappears by itself.">
          <Input id="new_in_days" type="number" inputMode="numeric" min={1} max={365} required className="max-w-32" value={values.new_in_days} onChange={(e) => set("new_in_days", e.target.value)} aria-describedby="new_in_days-help" />
        </Field>
        <div>
          <h3 className="text-sm font-medium">Standard picture for shared links</h3>
          <p className="mb-2 text-sm text-muted-foreground">
            Used when you share the homepage or a page. Products always use their own photo. Without one, your name is shown.
          </p>
          <SingleImage image={values.share} onChange={(image) => set("share", image)} onBusyChange={setBusy} />
        </div>
      </FormCard>
      <SaveBar dirty={dirty} saving={saving} busyLabel={busy ? "Uploading image..." : undefined} />
    </form>
  );
}
