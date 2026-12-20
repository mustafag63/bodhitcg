import { ChevronRight, Globe, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NAV_ITEMS } from "@/components/admin/nav-items";
import { PageHeader } from "@/components/admin/page-header";
import { LogoutButton } from "@/components/logout-button";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;
export const metadata: Metadata = { title: "More" };

export default async function MorePage() {
  await requireAdmin();

  return (
    <>
      <PageHeader title="More" />
      <ul className="mb-6 divide-y rounded-xl border bg-card">
        {NAV_ITEMS.map(({ href, label, help, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-4 p-4">
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted-foreground">{help}</span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
        <li>
          <a href="/nl" className="flex items-center gap-4 p-4 font-semibold">
            <Globe className="size-5 shrink-0" aria-hidden />
            View site
          </a>
        </li>
        <li>
          <LogoutButton className="flex w-full items-center gap-4 p-4 font-semibold disabled:opacity-50">
            <LogOut className="size-5 shrink-0" aria-hidden />
            Log out
          </LogoutButton>
        </li>
      </ul>
    </>
  );
}
