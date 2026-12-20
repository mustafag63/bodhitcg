import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { suggest } from "@/lib/search";

/** Suggestions while typing in the search box: /api/search?locale=nl&q=char */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const locale = params.get("locale");
  // The same words always give the same cache entry.
  const query = (params.get("q") ?? "").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 100);
  if (!hasLocale(routing.locales, locale) || query.length < 2) return Response.json({ error: "Bad request" }, { status: 400 });

  try {
    return Response.json(await suggest(query, locale), {
      // Short: this copy does not know when the owner changes something.
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Search is not available" }, { status: 503 });
  }
}
