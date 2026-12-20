import "server-only";

/** The public address, used in shared links. Set SITE_URL once there is a custom domain. */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (
    process.env.SITE_URL?.replace(/\/$/, "") ||
    (vercel ? `https://${vercel}` : `http://localhost:${process.env.PORT ?? 3000}`)
  );
}
