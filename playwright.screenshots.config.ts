import { defineConfig, devices } from "@playwright/test";

// Takes the pictures for the visual review. It is no part of `pnpm test:e2e`.
// Run it alone: like the other configs it builds into `.next`. The pictures go
// to `.takumi/state/milestone-2-screenshots/`, which git ignores.
const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/screenshots",
  outputDir: "test-results/screenshots",
  // One worker: the secret box pictures share the boxes of one account.
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [["list"]],
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
    // A fixed start, so the homepage looks the same on every machine. The gate stays open.
    env: { EVENT_START_AT: "2025-12-26T18:30:00+07:00", PRELAUNCH_GATE_ENABLED: "false" },
  },
});
