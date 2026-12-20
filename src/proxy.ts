import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { EDITOR_HINT, HINT_OPTIONS } from "./lib/auth/editor-hint";
import { isValidToken, SESSION_COOKIE } from "./lib/auth/token";

const publicSite = createMiddleware(routing);

/** Keeps the bar on the public site in step with the session, also after it ran out. */
function withHint(response: NextResponse, signedIn: boolean) {
  if (signedIn) response.cookies.set(EDITOR_HINT, "1", HINT_OPTIONS);
  else response.cookies.delete(EDITOR_HINT);
  return response;
}

/** First gate. Every admin page and server action also checks the session itself. */
async function admin(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { SESSION_SECRET: sessionSecret, ADMIN_PASSWORD: adminPassword } = process.env;
  const signedIn =
    !!sessionSecret &&
    !!adminPassword &&
    (await isValidToken(request.cookies.get(SESSION_COOKIE)?.value, { sessionSecret, adminPassword }));
  const onLogin = pathname === "/admin/login";

  if (signedIn && onLogin) return withHint(NextResponse.redirect(new URL("/admin", request.url)), true);
  if (signedIn || onLogin) return withHint(NextResponse.next(), signedIn);
  // Server actions answer for themselves, so a form can say "you are logged out" and keep its text.
  if (request.method === "POST" && request.headers.has("next-action")) return NextResponse.next();

  return withHint(NextResponse.redirect(new URL("/admin/login", request.url)), false);
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  return pathname === "/admin" || pathname.startsWith("/admin/")
    ? admin(request)
    : publicSite(request);
}

export const config = {
  matcher: [
    "/admin/:path*",
    // Everything except the API, Next.js internals and files with an extension.
    "/((?!api(?:/|$)|_next|_vercel|.*\\..*).*)",
  ],
};
