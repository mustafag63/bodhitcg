import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <>
      <PageHeader title="Not found" help="This item does not exist any more. If you deleted it, look in the trash." />
      <div className="flex gap-2">
        <Button asChild><Link href="/admin">Dashboard</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/trash">Open trash</Link></Button>
      </div>
    </>
  );
}
