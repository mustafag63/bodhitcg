import "server-only";
import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { adminDb } from "@/lib/supabase/admin";
import { EDITOR_HINT } from "./editor-hint";
import { createToken, isValidToken, SESSION_COOKIE, SESSION_SECONDS } from "./token";

const ATTEMPTS_PER_IP = 5;
const ATTEMPTS_SITE_WIDE = 50;
const WINDOW_MINUTES = 15;

export async function isAdmin(): Promise<boolean> {
  return isValidToken((await cookies()).get(SESSION_COOKIE)?.value, env);
}

/** Call this first in every admin page and every admin server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession(): Promise<void> {
  const jar = await cookies();
  const options = {
    // "pnpm dev" runs over plain http, where a phone would refuse a secure cookie.
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  } as const;
  jar.set(SESSION_COOKIE, await createToken(env), { ...options, httpOnly: true });
  jar.set(EDITOR_HINT, "1", options);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(EDITOR_HINT);
}

/** Vercel sets this header itself. Addresses are stored only as a keyed hash. */
async function visitorHash(): Promise<string> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", env.sessionSecret).update(`ip:${ip}`).digest("hex");
}

/** False when there were too many attempts. Throws when it cannot check, so login stays shut. */
export async function registerLoginAttempt(): Promise<boolean> {
  const { data, error } = await adminDb().rpc("register_login_attempt", {
    p_ip_hash: await visitorHash(),
    p_per_ip: ATTEMPTS_PER_IP,
    p_site_wide: ATTEMPTS_SITE_WIDE,
    p_window: `${WINDOW_MINUTES} minutes`,
  });
  if (error) throw new Error(`Login limit check failed: ${error.message}`);
  return data === true;
}

export async function clearLoginAttempts(): Promise<void> {
  await adminDb().from("login_attempts").delete().eq("ip_hash", await visitorHash());
}

/** The only way admin pages and actions should reach the database with full access. */
export async function authorizedDb() {
  await requireAdmin();
  return adminDb();
}
