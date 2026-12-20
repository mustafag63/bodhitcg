import {
  FolderTree,
  House,
  Layers,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  MessageCircle,
  Trash2,
} from "lucide-react";

export type NavItem = { href: string; label: string; help: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", help: "Your stock at a glance", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", help: "Cards, slabs and sealed: add, edit and sell", icon: Layers },
  { href: "/admin/homepage", label: "Homepage", help: "Slides, sections and the announcement bar", icon: House },
  { href: "/admin/categories", label: "Categories", help: "Eras, sets and collections", icon: FolderTree },
  { href: "/admin/lists", label: "Lists", help: "Rarities, languages, conditions, badges and more", icon: ListChecks },
  { href: "/admin/contact", label: "Contact", help: "WhatsApp, Instagram and the prepared message", icon: MessageCircle },
  { href: "/admin/trash", label: "Trash", help: "Restore deleted items within 30 days", icon: Trash2 },
];

export function isActive(href: string, pathname: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
