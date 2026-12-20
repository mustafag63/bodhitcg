import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "admin_session";
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

type Secrets = { sessionSecret: string; adminPassword: string };

/** The password is part of the key, so changing it signs out every device. */
function signingKey({ sessionSecret, adminPassword }: Secrets) {
  return createHmac("sha256", sessionSecret).update(`session:${adminPassword}`).digest();
}

export function createToken(secrets: Secrets): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(signingKey(secrets));
}

export async function isValidToken(token: string | undefined, secrets: Secrets): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, signingKey(secrets), { algorithms: ["HS256"], subject: "admin" });
    return true;
  } catch {
    return false;
  }
}

/** Compares fixed-length hashes, so timing reveals neither the content nor the length. */
export function passwordMatches(given: string, expected: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(given), hash(expected));
}

/** Only addresses inside the admin, so a crafted login link cannot send the owner elsewhere. */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || !/^\/admin(?:[/?]|$)/.test(next)) return "/admin";
  const url = new URL(next, "http://internal");
  const inside = url.pathname === "/admin" || url.pathname.startsWith("/admin/");
  return inside && url.pathname !== "/admin/login" ? url.pathname + url.search : "/admin";
}
