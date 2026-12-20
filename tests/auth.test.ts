import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { createToken, isValidToken, passwordMatches, safeNextPath } from "@/lib/auth/token";

const secrets = { sessionSecret: "s".repeat(44), adminPassword: "correct horse battery" };

describe("session token", () => {
  it("accepts its own token", async () => {
    expect(await isValidToken(await createToken(secrets), secrets)).toBe(true);
  });

  it("rejects missing, changed and foreign tokens", async () => {
    const token = await createToken(secrets);
    expect(await isValidToken(undefined, secrets)).toBe(false);
    expect(await isValidToken(`${token.slice(0, -4)}AAAA`, secrets)).toBe(false);
    expect(await isValidToken(token, { ...secrets, sessionSecret: "x".repeat(44) })).toBe(false);
  });

  it("stops working when the password changes", async () => {
    const token = await createToken(secrets);
    expect(await isValidToken(token, { ...secrets, adminPassword: "new" })).toBe(false);
  });

  it("rejects an unsigned token", async () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${part({ alg: "none" })}.${part({ sub: "admin", exp: 9999999999 })}.`;
    expect(await isValidToken(unsigned, secrets)).toBe(false);
  });

  it("rejects a token signed with the plain session secret", async () => {
    const forged = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("admin")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(secrets.sessionSecret));
    expect(await isValidToken(forged, secrets)).toBe(false);
  });
});

it("compares passwords", () => {
  expect(passwordMatches("secret", "secret")).toBe(true);
  expect(passwordMatches("secret ", "secret")).toBe(false);
  expect(passwordMatches("", "secret")).toBe(false);
});

it("only returns to addresses inside the admin", () => {
  expect(safeNextPath("/admin/products?q=ajax")).toBe("/admin/products?q=ajax");
  for (const bad of ["https://evil.com", "//evil.com", "/admin.evil.com", "/admin/../nl", "/admin/login", "/nl", null]) {
    expect(safeNextPath(bad), String(bad)).toBe("/admin");
  }
});
