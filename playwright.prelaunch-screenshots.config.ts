import { defineConfig, devices } from "@playwright/test";

import { prelaunchEnv } from "./tests/e2e-prelaunch/support/prelaunch-settings";

// The countdown pictures, on a server whose gate is locked. Run it alone, as
// playwright.prelaunch.config.ts explains.
const port = 3101;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/screenshots-prelaunch",
  outputDir: "test-results/prelaunch-screenshots",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/api/event-start`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: prelaunchEnv,
  },
});
