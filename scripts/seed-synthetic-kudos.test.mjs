import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const seedScript = fileURLToPath(new URL("./seed-synthetic-kudos.mjs", import.meta.url));

const placeholderKey = "placeholder-service-role-key";

// The child runs outside the project folder and with a replaced environment,
// so it cannot pick up .env.local, and every case stops before a client exists.
function runSeed(env) {
  return spawnSync(process.execPath, [seedScript], {
    cwd: tmpdir(),
    env,
    encoding: "utf8",
    timeout: 15_000,
  });
}

describe("seed-synthetic-kudos.mjs (AC-K-09, XC-1)", () => {
  it.each([
    ["a hosted project", "https://abcdefghijklmnop.supabase.co"],
    ["a host that starts with localhost", "http://localhost.evil.test:54321"],
    ["a LAN address", "http://192.168.1.10:54321"],
    ["the local stack with a path", "http://127.0.0.1:54321/rest/v1"],
  ])("exits 1 with a refusal when pointed at %s", (_label, url) => {
    const result = runSeed({ NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: placeholderKey });

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Refusing to use this Supabase URL/);
    expect(result.stderr).not.toContain(new URL(url).hostname === "127.0.0.1" ? "rest/v1" : new URL(url).hostname);
    expect(result.stderr).not.toContain(placeholderKey);
    expect(result.stdout).toBe("");
  });

  it("exits 1 with a refusal when no URL is set", () => {
    const result = runSeed({ SUPABASE_SERVICE_ROLE_KEY: placeholderKey });

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Refusing to use this Supabase URL/);
  });

  it("exits 1 naming the service role key when it is missing", () => {
    const result = runSeed({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_SERVICE_ROLE_KEY: " " });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Missing environment variables: SUPABASE_SERVICE_ROLE_KEY");
    expect(result.stdout).toBe("");
  });
});
