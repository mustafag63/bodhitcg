import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { authorizedDb } from "@/lib/auth/session";
import { imageUrl } from "@/lib/images";

const STATUSES = [
  { key: "available", label: "Available" },
  { key: "reserved", label: "Reserved" },
  { key: "sold", label: "Sold" },
] as const;

export const instant = false;
export default async function DashboardPage() {
  const db = await authorizedDb();
  const [counts, recent, settings] = await Promise.all([
    Promise.all(
      STATUSES.map(async ({ key }) => {
        const { count, error } = await db
          .from("jerseys")
          .select("id", { count: "exact", head: true })
          .eq("status", key)
          .is("deleted_at", null);
        if (error) throw error;
        return count ?? 0;
      }),
    ),
    db
      .from("jerseys")
      .select(
        "id, status, created_at, club:categories!jerseys_club_id_fkey(name_en, name_nl), season:list_options!jerseys_season_id_fkey(name_en, name_nl), type:list_options!jerseys_type_id_fkey(name_en, name_nl), images:jersey_images(storage_path, position)",
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(6),
    db.from("site_settings").select("whatsapp_number, instagram_handle").single(),
  ]);
  if (recent.error) throw recent.error;
  if (settings.error) throw settings.error;
  const unreachable = !settings.data.whatsapp_number && !settings.data.instagram_handle;

  return (
    <>
      <PageHeader title="Dashboard">
        <Button asChild>
          <Link href="/admin/jerseys/new">
            <Plus aria-hidden />
            Add jersey
          </Link>
        </Button>
      </PageHeader>

      {unreachable && (
        <Link href="/admin/contact" className="mb-4 block rounded-xl bg-brand p-4 text-ink">
          <span className="block font-bold">Customers cannot contact you yet</span>
          <span className="text-sm underline">Add your WhatsApp number or Instagram name</span>
        </Link>
      )}

      <ul className="grid grid-cols-3 gap-3">
        {STATUSES.map(({ key, label }, i) => (
          <li key={key}>
            <Link
              href={`/admin/jerseys?status=${key}`}
              className="block rounded-xl border bg-card p-4 hover:border-foreground"
            >
              <span className="block text-3xl font-extrabold tabular-nums">{counts[i]}</span>
              <span className="text-sm text-muted-foreground">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-8 text-lg font-bold">Recently added</h2>
      {recent.data.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-muted-foreground">
          No jerseys yet. Add your first one to see it here.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {recent.data.map((jersey) => {
            const cover = jersey.images.toSorted((a, b) => a.position - b.position)[0];
            const name = [jersey.club, jersey.season, jersey.type]
              .map((part) => part && (part.name_en || part.name_nl))
              .filter(Boolean)
              .join(" ");
            return (
              <li key={jersey.id}>
                <Link href={`/admin/jerseys/${jersey.id}`} className="flex items-center gap-3 p-3">
                  <span className="relative h-15 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                    {cover && (
                      <Image src={imageUrl(cover.storage_path)} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 text-pretty font-medium leading-snug">{name}</span>
                  <span className="text-sm capitalize text-muted-foreground">{jersey.status}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
