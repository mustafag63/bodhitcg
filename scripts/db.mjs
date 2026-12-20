// Runs the Supabase CLI against the database in SUPABASE_DB_URL.
//   pnpm db:push            apply new migrations
//   pnpm db:push --dry-run  show what would be applied
//   pnpm db:types           regenerate src/lib/supabase/types.ts
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("SUPABASE_DB_URL is missing from .env.local");
  process.exit(1);
}

const [command, ...extra] = process.argv.slice(2);
const supabase = (args, stdout) =>
  spawnSync("supabase", args, { stdio: ["inherit", stdout, "inherit"], encoding: "utf8" });

if (command === "push") {
  process.exit(supabase(["db", "push", `--remote=${url}`, ...extra], "inherit").status ?? 1);
} else if (command === "types") {
  const result = supabase(["gen", "types", "typescript", `--remote=${url}`, "--schema", "public"], "pipe");
  if (result.status !== 0 || !result.stdout) process.exit(result.status || 1);
  writeFileSync("src/lib/supabase/types.ts", result.stdout);
} else {
  console.error("Use: push or types");
  process.exit(1);
}
