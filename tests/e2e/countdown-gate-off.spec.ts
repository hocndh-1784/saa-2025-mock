import { expect, test } from "@playwright/test";

// A regression guard: the proxy has answered this way since Phase 10, so the
// test passes before the countdown page exists and must still pass after.

test("with the gate off, /countdown leads to the homepage (CD-5)", async ({ request, baseURL }) => {
  const response = await request.get("/countdown", { maxRedirects: 0 });

  expect([302, 303, 307, 308]).toContain(response.status());
  expect(new URL(response.headers()["location"] ?? "/no-location-header", baseURL).pathname).toBe("/");
});
