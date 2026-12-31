import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const seedScript = fileURLToPath(new URL("./seed-synthetic-accounts.mjs", import.meta.url));

const placeholderEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role-key",
  DEMO_ACCOUNT_PASSWORD: "placeholder-demo-password",
};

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

describe("seed-synthetic-accounts.mjs (AC-D-06)", () => {
  it.each([
    ["a hosted project", "https://abcdefghijklmnop.supabase.co"],
    ["a host that starts with localhost", "http://localhost.evil.test:54321"],
    ["a LAN address", "http://192.168.1.10:54321"],
  ])("exits 1 with a refusal when pointed at %s", (_label, url) => {
    const result = runSeed({ ...placeholderEnv, NEXT_PUBLIC_SUPABASE_URL: url });

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Refusing to use this Supabase URL/);
    expect(result.stderr).not.toContain(new URL(url).hostname);
    expect(result.stdout).toBe("");
  });

  it("exits 1 with a refusal when no URL is set", () => {
    const result = runSeed({
      SUPABASE_SERVICE_ROLE_KEY: placeholderEnv.SUPABASE_SERVICE_ROLE_KEY,
      DEMO_ACCOUNT_PASSWORD: placeholderEnv.DEMO_ACCOUNT_PASSWORD,
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Refusing to use this Supabase URL/);
  });

  it.each(["SUPABASE_SERVICE_ROLE_KEY", "DEMO_ACCOUNT_PASSWORD"])(
    "exits 1 naming %s when it is missing, without printing the other secret",
    (missingName) => {
      const result = runSeed({ ...placeholderEnv, [missingName]: "" });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(`Missing environment variables: ${missingName}`);
      expect(result.stderr).not.toContain("placeholder-");
      expect(result.stdout).toBe("");
    },
  );
});
