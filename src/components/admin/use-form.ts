"use client";

import { useState } from "react";
import { useUnsavedWarning } from "./save-bar";

/** State for a form with one Save button. "save" returns something truthy when it worked. */
export function useForm<T extends object>(initial: T, save: (values: T) => Promise<unknown>, busy = false) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning((dirty || busy) && !saving);

  return {
    values,
    dirty,
    saving,
    set: <K extends keyof T>(key: K, value: T[K]) => setValues((current) => ({ ...current, [key]: value })),
    submit: async (event: React.FormEvent) => {
      event.preventDefault();
      setSaving(true);
      if (await save(values)) setSaved(values);
      setSaving(false);
    },
  };
}
