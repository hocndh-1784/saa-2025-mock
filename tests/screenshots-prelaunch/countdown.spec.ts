import { expect, test, type Page } from "@playwright/test";

import type { EventStartBody } from "../../src/features/prelaunch/event-start-response";
import {
  chooseLocale,
  messagesOf,
  openInLocale,
  prepare,
  take,
  variants,
} from "../screenshots/support/take-screenshot";

// The countdown page with the gate locked. The page shows 00 only when the
// start cannot be read, because at zero it leaves for the homepage. The
// homepage before and after the event is in tests/screenshots.

const serverNow = new Date("2025-12-20T03:00:00.000Z");
const start: EventStartBody = { startsAt: "2025-12-26T11:30:00.000Z", serverNow: serverNow.toISOString() };

const expectBlocks = (page: Page, text: string) =>
  expect.poll(async () => ((await page.getByRole("timer").textContent()) ?? "").replace(/\s+/g, "")).toBe(text);

for (const variant of variants) {
  test(`countdown at ${variant.width}px in ${variant.locale}`, async ({ page, context, baseURL }) => {
    await prepare(page, variant);
    await chooseLocale(context, variant, baseURL);
    await page.clock.setFixedTime(serverNow);
    await page.route("**/api/event-start", (route) => route.fulfill({ json: start }));
    await openInLocale(page, "/countdown", variant);
    const title = page.getByRole("heading", { level: 1, name: messagesOf[variant.locale].countdown.title, exact: true });
    await expect(title).toBeVisible();
    await expectBlocks(page, "06DAYS08HOURS30MINUTES");
    await take(page, variant, "countdown-before-the-event");

    await page.unroute("**/api/event-start");
    await page.route("**/api/event-start", (route) => route.fulfill({ status: 500, body: "" }));
    await openInLocale(page, "/countdown", variant);
    await expectBlocks(page, "00DAYS00HOURS00MINUTES");
    await take(page, variant, "countdown-start-unknown");
  });
}
