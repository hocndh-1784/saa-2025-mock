import { expect, test, type Page } from "@playwright/test";

import type { EventStartBody } from "../../src/features/prelaunch/event-start-response";

// Screen 8PJQswPZmU, signed out, on the server of playwright.prelaunch.config.ts:
// gate locked, start in 2099. Where a test needs another start it answers
// `/api/event-start` itself and moves the clock of the page. The gate on the
// server never changes.

const countdownPath = "/countdown";
const titleVi = "Sự kiện sẽ bắt đầu sau";
const titleEn = "Event starts in";
const secondMs = 1_000;
const minuteMs = 60 * secondMs;
const dayMs = 24 * 60 * minuteMs;
const serverNow = new Date("2025-12-20T03:00:00.000Z");

const title = (page: Page, text: string) => page.getByRole("heading", { level: 1, name: text, exact: true });
const blocks = async (page: Page) => ((await page.getByRole("timer").textContent()) ?? "").replace(/\s+/g, "");
const expectBlocks = (page: Page, days: string, hours: string, minutes: string) =>
  expect.poll(() => blocks(page)).toBe(`${days}DAYS${hours}HOURS${minutes}MINUTES`);

async function answerEventStart(page: Page, msUntilStart: number): Promise<void> {
  const body: EventStartBody = {
    startsAt: new Date(serverNow.getTime() + msUntilStart).toISOString(),
    serverNow: serverNow.toISOString(),
  };
  await page.route("**/api/event-start", (route) => route.fulfill({ json: body }));
}

async function openCountdown(page: Page, text = titleVi): Promise<void> {
  await page.goto(countdownPath);
  await expect(title(page, text)).toBeVisible();
}

test.describe("countdown page", { tag: "@phase-16" }, () => {
  test("shows the title and three two-digit blocks with the days capped at 99, and no shell (CD-2, CD-3)", async ({
    page,
  }) => {
    const response = await page.goto(countdownPath);

    expect(response?.status()).toBe(200);
    await expect(title(page, titleVi)).toBeVisible();
    // The server's real start is decades away. Nothing is written for seconds: the text ends at MINUTES.
    await expect.poll(() => blocks(page)).toMatch(/^99DAYS([01]\d|2[0-3])HOURS[0-5]\dMINUTES$/);
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("link")).toHaveCount(0);
  });

  test("shows the English title to a visitor who chose English (CD-2)", async ({ page, context, baseURL }) => {
    if (!baseURL) {
      throw new Error("The Playwright config sets no baseURL.");
    }
    await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL }]);

    await openCountdown(page, titleEn);

    await expect(title(page, titleVi)).toHaveCount(0);
  });

  test("counts from the server's time on a device whose clock is three days ahead, and moves on (CD-3)", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date(serverNow.getTime() + 3 * dayMs) });
    await answerEventStart(page, dayMs + 2 * 60 * minuteMs + 3 * minuteMs + 30 * secondMs);
    await openCountdown(page);
    await expectBlocks(page, "01", "02", "03");

    await page.clock.fastForward(minuteMs);

    await expectBlocks(page, "01", "02", "02");
  });

  // The server of this run stays locked, so the homepage request is answered here. A locked server
  // would send it back to the countdown.
  test("goes to the homepage when the countdown reaches zero, and not before (CD-4)", async ({ page }) => {
    await page.clock.install({ time: serverNow });
    await answerEventStart(page, 90 * secondMs);
    let homepageRequests = 0;
    await page.route(
      (url) => url.pathname === "/",
      async (route) => {
        homepageRequests += 1;
        await route.fulfill({ contentType: "text/html", body: "<p>Synthetic homepage</p>" });
      },
    );
    await openCountdown(page);
    await expectBlocks(page, "00", "00", "01");
    expect(homepageRequests, "nothing asks for the homepage while time is left").toBe(0);
    expect(new URL(page.url()).pathname).toBe(countdownPath);

    await page.clock.fastForward(2 * minuteMs);

    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(page.getByText("Synthetic homepage")).toBeVisible();
  });

  for (const failure of ["a lost connection", "a server error"] as const) {
    test(`shows 00 and stays on the page after ${failure}, and the lock holds (CD-6)`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      let answered = 0;
      await page.route("**/api/event-start", async (route) => {
        answered += 1;
        await (failure === "a lost connection" ? route.abort("failed") : route.fulfill({ status: 500, body: "" }));
      });
      await openCountdown(page);
      await expect.poll(() => answered).toBeGreaterThan(0);

      await expectBlocks(page, "00", "00", "00");
      await page.waitForLoadState("networkidle");
      expect(new URL(page.url()).pathname).toBe(countdownPath);
      expect(pageErrors).toEqual([]);
      const homepage = await page.request.get("/", { maxRedirects: 0 });
      expect(new URL(homepage.headers()["location"] ?? "/no-location-header", page.url()).pathname).toBe(countdownPath);
    });
  }

  test("fits a 375px window (CD-2)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openCountdown(page);

    const box = await page.getByRole("timer").boundingBox();
    expect(box).not.toBeNull();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(375);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(
      false,
    );
  });
});
