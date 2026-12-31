import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const outputFile = resolve(process.cwd(), "src/lib/supabase/database-types.ts");

// The arguments are fixed and never include --remote, so this can only read the
// local development database. Extra command-line arguments are ignored.
const generated = spawnSync("supabase", ["gen", "types", "--schema", "public"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});

if (generated.status !== 0 || !generated.stdout.includes("export type Database")) {
  console.error("Type generation failed or returned no Database type; the existing file was left as it is.");
  process.exitCode = 1;
} else {
  mkdirSync(dirname(outputFile), { recursive: true });
  writeFileSync(outputFile, generated.stdout);
  console.log("Wrote src/lib/supabase/database-types.ts from the local database.");
}
