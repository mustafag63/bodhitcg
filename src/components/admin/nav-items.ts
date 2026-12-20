import {
  FolderTree,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  MessageCircle,
  Shirt,
  Trash2,
} from "lucide-react";

export type NavItem = { href: string; label: string; help: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", help: "Your stock at a glance", icon: LayoutDashboard },
  { href: "/admin/jerseys", label: "Jerseys", help: "Add, edit and sell jerseys", icon: Shirt },
  { href: "/admin/categories", label: "Categories", help: "Leagues, clubs and collections", icon: FolderTree },
  { href: "/admin/lists", label: "Lists", help: "Sizes, seasons, types, conditions and badges", icon: ListChecks },
  { href: "/admin/contact", label: "Contact", help: "WhatsApp, Instagram and the prepared message", icon: MessageCircle },
  { href: "/admin/trash", label: "Trash", help: "Restore deleted items within 30 days", icon: Trash2 },
];

export function isActive(href: string, pathname: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
