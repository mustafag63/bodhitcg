import Image from "next/image";
import { imageUrl } from "@/lib/images";

/** The uploaded logo, or the name of the site in the heading font. */
export function Logo({ settings }: { settings: { logo_path: string | null; site_name: string } }) {
  if (!settings.logo_path) return settings.site_name;
  return (
    <Image src={imageUrl(settings.logo_path)} alt={settings.site_name} width={176} height={36} loading="eager" className="h-9 w-auto max-w-44 object-contain object-left" />
  );
}
