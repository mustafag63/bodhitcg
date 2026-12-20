import type { Metadata } from "next";
import Link from "next/link";
import en from "../../messages/en.json";
import nl from "../../messages/nl.json";
import { DEFAULT_SITE_NAME } from "@/lib/site-defaults";
import { DEFAULT_THEME, themeToCssVars } from "@/lib/theme";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = { title: `404 | ${DEFAULT_SITE_NAME}`, icons: { icon: "/icon.svg" } };

/** For addresses outside /nl and /en, where the visitor's language is unknown. */
export default function GlobalNotFound() {
  return (
    <html lang="nl" className={fontVariables} style={themeToCssVars(DEFAULT_THEME)}>
      <body className="grid min-h-dvh content-center gap-12 px-4 py-16 sm:px-6">
        {([["nl", nl], ["en", en]] as const).map(([locale, messages]) => (
          <section key={locale} lang={locale}>
            <h1 className="display text-balance text-4xl">{messages.NotFound.title}</h1>
            <p className="mt-2 max-w-prose text-muted">{messages.NotFound.body}</p>
            <Link
              href={`/${locale}`}
              className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-accent px-6 font-semibold text-on-accent"
            >
              {messages.NotFound.home}
            </Link>
          </section>
        ))}
      </body>
    </html>
  );
}
