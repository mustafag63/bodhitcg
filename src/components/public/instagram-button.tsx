"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

/** Works on plain http too, where the modern clipboard is not available. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  }
}

/** Instagram cannot receive a prepared message, so it is copied first and pasted by the visitor. */
export function InstagramButton({ href, message, className }: { href: string; message: string; className: string }) {
  const t = useTranslations("Product");
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  if (state === "idle") {
    return (
      <button type="button" className={className} onClick={async () => setState((await copyText(message)) ? "copied" : "failed")}>
        {t("askInstagram")}
      </button>
    );
  }
  return (
    <div className="rounded-lg border-2 border-edge p-4">
      <p role="status" className="font-semibold">{t(state === "copied" ? "copied" : "copyFailed")}</p>
      <p className="mt-2 select-all whitespace-pre-line break-words rounded bg-ink p-3 text-sm">{message}</p>
      <a href={href} target="_blank" rel="noopener" autoFocus className={`${className} mt-3`}>
        {t("openInstagram")}
      </a>
    </div>
  );
}
