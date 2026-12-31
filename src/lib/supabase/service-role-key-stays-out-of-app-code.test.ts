import { readdirSync, readFileSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";

import { describe, expect, it } from "vitest";

// Static guard. It reads source text only and runs no app code.
const srcRoot = resolve(process.cwd(), "src");
const envRoot = join(srcRoot, "lib", "env");
const guardFileName = "service-role-key-stays-out-of-app-code.test.ts";
const keyVariable = "SUPABASE_SERVICE_ROLE_KEY";

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

describe("static guard: the service-role key stays out of app code", () => {
  it("no file under src/ outside src/lib/env names the service-role key variable", () => {
    const offenders = filesUnder(srcRoot)
      .filter((path) => !path.startsWith(envRoot + sep) && basename(path) !== guardFileName)
      .filter((path) => readFileSync(path, "utf8").includes(keyVariable))
      .map((path) => relative(process.cwd(), path));

    expect(offenders, "files under src/ outside src/lib/env that name the service-role key").toEqual([]);
  });
});
