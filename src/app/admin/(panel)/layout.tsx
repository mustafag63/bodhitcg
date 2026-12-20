import { BottomNav, Sidebar } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth/session";
import { DEFAULT_SITE_NAME } from "@/lib/site-defaults";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();

  return (
    <div className="md:flex">
      <Sidebar siteName={DEFAULT_SITE_NAME} />
      <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:py-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
