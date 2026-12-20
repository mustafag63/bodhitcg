import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { DEFAULT_SITE_NAME } from "@/lib/site-defaults";
import { LanguageLinks, LanguageSwitcher } from "./language-switcher";

export function SiteHeader() {
  return (
    <header className="bg-ink text-paper">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-xl font-extrabold tracking-tight">
          {DEFAULT_SITE_NAME}
        </Link>
        <Suspense fallback={<LanguageLinks href="/" />}>
          <LanguageSwitcher />
        </Suspense>
      </div>
    </header>
  );
}
