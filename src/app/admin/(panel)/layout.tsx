import { AdminHeader, BottomNav, Sidebar } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth/session";
import { DEFAULT_SITE_NAME } from "@/lib/site-defaults";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();

  return (
    <div className="md:flex">
      <Sidebar siteName={DEFAULT_SITE_NAME} />
      <div className="min-w-0 flex-1">
        <AdminHeader siteName={DEFAULT_SITE_NAME} />
        <main className="px-4 pb-28 pt-5 md:p-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
