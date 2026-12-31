import { request as httpRequest } from "node:http";

import { expect, test, type APIResponse } from "@playwright/test";

import type { EventStartBody } from "../../src/features/prelaunch/event-start-response";
import { eventStartInstant, redirectStatuses } from "./support/prelaunch-settings";

// Signed out, gate locked (PRELAUNCH_GATE_ENABLED=true, start in 2099). No
// sign-in is needed, and no page exists yet for /countdown (Phase 16).

const countdownPath = "/countdown";
const maxClockSkewMs = 5_000;

function requireBaseURL(baseURL: string | undefined): string {
  if (!baseURL) {
    throw new Error("The Playwright config sets no baseURL.");
  }
  return baseURL;
}

// Node's HTTP client sends exactly the Host header it is given and does not follow
// redirects, so a failure here can only come from the app.
function getWithHost(baseURL: string, path: string, host: string): Promise<{ status: number; location?: string }> {
  const target = new URL(baseURL);
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      { hostname: target.hostname, port: target.port, path, method: "GET", headers: { host } },
      (res) => {
        res.resume();
        resolve({ status: res.statusCode ?? 0, location: res.headers.location });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

function expectRedirectToCountdown(response: APIResponse, baseURL: string, reason: string): void {
  expect(redirectStatuses, reason).toContain(response.status());
  const target = new URL(response.headers()["location"] ?? "/no-location-header", baseURL);
  expect(target.origin, reason).toBe(new URL(baseURL).origin);
  expect(`${target.pathname}${target.search}`, reason).toBe(countdownPath);
  expect(response.headers()["cache-control"], reason).toContain("no-store");
}

test.describe("prelaunch gate, locked (CD-1)", () => {
  for (const path of ["/", "/awards", "/login", "/kudos", "/profile"]) {
    test(`sends ${path} to the countdown on this origin`, async ({ request, baseURL }) => {
      const response = await request.get(path, { maxRedirects: 0 });

      expectRedirectToCountdown(response, requireBaseURL(baseURL), `${path} while locked`);
    });
  }

  test("never redirects the countdown itself, which would loop", async ({ request }) => {
    const response = await request.get(countdownPath, { maxRedirects: 0 });

    expect(redirectStatuses).not.toContain(response.status());
  });

  test("answers the event start to a signed-out visitor as JSON that nothing caches", async ({ request }) => {
    const response = await request.get("/api/event-start", { maxRedirects: 0 });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["set-cookie"]).toBeUndefined();
    const body = (await response.json()) as EventStartBody;
    expect(Object.keys(body).sort()).toEqual(["serverNow", "startsAt"]);
    expect(body.startsAt).toBe(eventStartInstant);
    expect(Math.abs(Date.parse(body.serverNow) - Date.now())).toBeLessThan(maxClockSkewMs);
  });

  test("serves a static placeholder while locked (regression guard)", async ({ request }) => {
    const response = await request.get("/placeholders/avatar-01.svg", { maxRedirects: 0 });

    expect(response.status()).toBe(200);
  });

  for (const path of ["/", countdownPath, "/api/event-start"]) {
    test(`answers 400 to a Host that is not loopback on ${path} while locked`, async ({ baseURL }) => {
      const response = await getWithHost(requireBaseURL(baseURL), path, "saa.example.test");

      expect(response.status).toBe(400);
      expect(response.location).toBeUndefined();
    });
  }
});
