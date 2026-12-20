"use client";

import { ExternalLink, FolderTree, Layers, LayoutDashboard, LogOut, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { isActive, NAV_ITEMS } from "./nav-items";

export function Sidebar({ siteName }: { siteName: string }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-ink p-4 text-white md:flex">
      <Link href="/admin" className="px-3 py-2 text-xl font-extrabold tracking-tight">
        {siteName}
      </Link>
      <nav aria-label="Admin" className="mt-4 grid gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href, pathname) ? "page" : undefined}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white aria-[current]:bg-brand aria-[current]:text-ink"
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto grid gap-1">
        <a
          href="/nl"
          target="_blank"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden />
          View site
        </a>
        <form action={logout}>
          <button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">
            <LogOut className="size-4" aria-hidden />
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}

const BOTTOM_ITEMS = [
  { href: "/admin", label: "Home", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Layers },
  { href: "/admin/products/new", label: "Add", icon: Plus },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/more", label: "More", icon: Menu },
];

export function BottomNav() {
  const pathname = usePathname();
  const current =
    BOTTOM_ITEMS.filter((item) => isActive(item.href, pathname)).sort(
      (a, b) => b.href.length - a.href.length,
    )[0]?.href ?? "/admin/more";

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {BOTTOM_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className="grid h-16 place-content-center justify-items-center gap-1 text-xs font-medium text-muted-foreground aria-[current]:font-bold aria-[current]:text-foreground"
        >
          <Icon
            className={href.endsWith("/new") ? "size-7 rounded-md bg-brand p-1 text-ink" : "size-6"}
            aria-hidden
          />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <Button variant="outline" size="lg" className="w-full">
        <LogOut aria-hidden />
        Log out
      </Button>
    </form>
  );
}
