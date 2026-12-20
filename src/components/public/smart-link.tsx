import { Link } from "@/i18n/navigation";
import type { ResolvedLink } from "@/lib/links";

/** A link from the admin: inside the site, or to another website in a new tab. */
export function SmartLink({ link, className, children }: { link: ResolvedLink; className: string; children: React.ReactNode }) {
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener" className={className}>{children}</a>
  ) : (
    <Link href={link.href} className={className}>{children}</Link>
  );
}
