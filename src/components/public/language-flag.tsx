import type { Option } from "@/lib/catalog";

/** Simple drawn flags, so they look the same on every phone. */
const FLAGS: Record<string, React.ReactNode> = {
  en: (
    <>
      <path fill="#1f3a93" d="M0 0h18v12H0z" />
      <path stroke="#fff" strokeWidth="2.4" d="m0 0 18 12M18 0 0 12" />
      <path stroke="#d8203a" strokeWidth="1" d="m0 0 18 12M18 0 0 12" />
      <path stroke="#fff" strokeWidth="4" d="M9 0v12M0 6h18" />
      <path stroke="#d8203a" strokeWidth="2.2" d="M9 0v12M0 6h18" />
    </>
  ),
  jp: (
    <>
      <path fill="#fff" d="M0 0h18v12H0z" />
      <circle cx="9" cy="6" r="3.4" fill="#d0103a" />
    </>
  ),
  nl: (
    <>
      <path fill="#fff" d="M0 0h18v12H0z" />
      <path fill="#b3202c" d="M0 0h18v4H0z" />
      <path fill="#21468b" d="M0 8h18v4H0z" />
    </>
  ),
  de: (
    <>
      <path fill="#111" d="M0 0h18v4H0z" />
      <path fill="#d00" d="M0 4h18v4H0z" />
      <path fill="#ffce00" d="M0 8h18v4H0z" />
    </>
  ),
  fr: (
    <>
      <path fill="#fff" d="M0 0h18v12H0z" />
      <path fill="#1f3a93" d="M0 0h6v12H0z" />
      <path fill="#d8203a" d="M12 0h6v12h-6z" />
    </>
  ),
};

/** "EN" with its flag. A language the owner added has no flag and shows its name. */
export function LanguageFlag({ language, name }: { language: Option; name: string }) {
  const flag = FLAGS[language.slug];
  if (!flag) return <span>{name}</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 18 12" className="h-3 w-4.5 shrink-0 rounded-[2px]" aria-hidden>{flag}</svg>
      <span aria-hidden>{language.slug.toUpperCase()}</span>
      <span className="sr-only">{name}</span>
    </span>
  );
}
