import { HomeSections } from "@/components/public/home-sections";
import { getSite } from "@/lib/site-data";

export default async function HomePage() {
  const { settings } = await getSite();
  return (
    <>
      <h1 className="sr-only">{settings.site_name}</h1>
      <HomeSections />
    </>
  );
}
