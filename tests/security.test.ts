import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
const read = (path: string) => readFileSync(path, "utf8");
const source = files("src");

describe("every way into the admin checks the login", () => {
  it.each(source.filter((f) => f.startsWith("src/app/admin/(panel)") && f.endsWith("page.tsx")))("%s", (file) => {
    expect(read(file)).toMatch(/await (authorizedDb|requireAdmin)\(\)/);
  });

  const actions = source.filter((f) => /^["']use server["']/m.test(read(f)) && !f.endsWith("actions/auth.ts"));
  it.each(actions)("%s", (file) => {
    const functions = read(file).split(/^export async function /m).slice(1);
    expect(functions.length).toBeGreaterThan(0);
    for (const code of functions) {
      // Nothing may happen before the check inside adminAction.
      expect(code, code.split("(")[0]).toMatch(/Promise<ActionResult[\s\S]*?> \{\s*return adminAction\(/);
    }
  });
});

it("keeps server keys out of code that can reach the browser", () => {
  for (const file of source) {
    const code = read(file);
    expect(code, file).not.toMatch(/NEXT_PUBLIC_(SUPABASE|ADMIN|SESSION)/);
    if (/^["']use client["']/m.test(code)) expect(code, file).not.toMatch(/process\.env|supabase\/admin|lib\/env"/);
  }
  for (const file of ["src/lib/env.ts", "src/lib/supabase/admin.ts"]) expect(read(file)).toContain('import "server-only"');
});

it("never puts raw HTML on a page", () => {
  for (const file of source) expect(read(file), file).not.toContain("dangerouslySetInnerHTML");
});
