import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export function PageHeader({
  title,
  help,
  back,
  children,
}: {
  title: string;
  help?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6">
      {back && (
        <Link
          href={back.href}
          className="-ml-1 mb-1 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {children && <div className="flex gap-2">{children}</div>}
      </div>
      {help && <p className="mt-1 max-w-prose text-muted-foreground">{help}</p>}
    </header>
  );
}
