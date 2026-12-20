import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "./field";

/** The same text in Dutch and English, next to each other. */
export function TextPair<K extends string>({
  name,
  label,
  help = "",
  values,
  onChange,
  maxLength,
  rows,
  required,
}: {
  name: K;
  label: string;
  help?: string;
  values: Record<`${K}_nl` | `${K}_en`, string>;
  onChange: (key: `${K}_nl` | `${K}_en`, value: string) => void;
  maxLength: number;
  rows?: number;
  required?: boolean;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {(["nl", "en"] as const).map((lang) => {
        const id = `${name}_${lang}` as const;
        const props = {
          id, maxLength, value: values[id], "aria-describedby": `${id}-help`, required: required && lang === "nl",
          onChange: (event: { target: { value: string } }) => onChange(id, event.target.value),
        };
        return (
          <Field
            key={lang}
            id={id}
            label={`${label} in ${lang === "nl" ? "Dutch" : "English"}`}
            help={lang === "nl" ? help : "Leave empty to show the Dutch text."}
          >
            {rows ? <Textarea rows={rows} {...props} /> : <Input {...props} />}
          </Field>
        );
      })}
    </div>
  );
}
