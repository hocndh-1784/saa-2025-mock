import { defineConfig, devices } from "@playwright/test";

import { prelaunchEnv } from "./tests/e2e-prelaunch/support/prelaunch-settings";

// Run this config alone, never at the same time as playwright.config.ts: both
// run `next build` into the same `.next` folder. Its own port and environment
// keep the existing run apart. Its outputs sit under the folders that git and
// ESLint already ignore; a later run of the existing config clears them.
const port = 3101;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e-prelaunch",
  outputDir: "test-results/prelaunch",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report/prelaunch" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    // The root intentionally redirects to /countdown, which is not implemented until Phase 16.
    // Probe the actual public readiness endpoint instead of following a redirect to a 404.
    url: `${baseURL}/api/event-start`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: prelaunchEnv,
  },
});
