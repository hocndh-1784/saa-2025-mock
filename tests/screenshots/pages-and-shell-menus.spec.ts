import { expect, test } from "@playwright/test";

import { admin, userA } from "../fixtures/synthetic-accounts";
import { openHomepageSignedInAs } from "../e2e/support/reuse-signed-in-session";
import {
  accountButton,
  bellButton,
  languageButton,
  navItem,
  openMenu,
  quickActionsButton,
  toast,
  waitForHydration,
} from "../e2e/support/shell-locators";
import { loginButton } from "../e2e/support/sign-in-as";
import { chooseLocale, messagesOf, openInLocale, prepare, take, takeWholePage, variants } from "./support/take-screenshot";

// Pictures for the visual review of Phase 17. The checks here only make sure
// that the right thing is on the screen; a person judges the pictures.

// Six days, 8 hours and 30 minutes before the start set in playwright.screenshots.config.ts.
const beforeTheEvent = new Date("2025-12-20T10:00:00+07:00");
const afterTheEvent = new Date("2025-12-27T10:00:00+07:00");

for (const variant of variants) {
  const { width, locale } = variant;
  const messages = messagesOf[locale];

  test.describe(`${width}px ${locale}`, () => {
    test.beforeEach(async ({ page }) => {
      await prepare(page, variant);
    });

    test("login page", async ({ page, context, baseURL }) => {
      await chooseLocale(context, variant, baseURL);
      await openInLocale(page, "/login", variant);
      await expect(loginButton(page)).toBeVisible();
      await takeWholePage(page, variant, "login");
    });

    for (const { name, now, days } of [
      { name: "homepage-before-the-event", now: beforeTheEvent, days: "06" },
      { name: "homepage-after-the-event", now: afterTheEvent, days: "00" },
    ]) {
      test(name, async ({ page, context, baseURL }) => {
        await openHomepageSignedInAs(page, userA.email);
        await chooseLocale(context, variant, baseURL);
        await page.clock.setFixedTime(now);
        await openInLocale(page, "/", variant);
        await expect
          .poll(async () => ((await page.getByRole("timer").textContent()) ?? "").replace(/\s+/g, ""))
          .toContain(`${days}DAYS`);
        await takeWholePage(page, variant, name);
      });
    }

    test("awards page and the menus of the shell", async ({ page, context, baseURL }) => {
      await openHomepageSignedInAs(page, userA.email);
      await chooseLocale(context, variant, baseURL);
      await openInLocale(page, "/awards", variant);
      await takeWholePage(page, variant, "awards");

      for (const [name, trigger] of [
        ["menu-language", languageButton(page)],
        ["menu-account-user", accountButton(page, locale)],
      ] as const) {
        const panel = await openMenu(trigger);
        await take(page, variant, name);
        await page.keyboard.press("Escape");
        await expect(panel).toBeHidden();
      }

      const quickActions = quickActionsButton(page, locale);
      await waitForHydration(quickActions);
      await quickActions.click();
      await expect(navItem(page.locator("body"), messages.shell.rules)).toBeVisible();
      await take(page, variant, "menu-floating-button");
      await page.keyboard.press("Escape");

      await bellButton(page, locale).click();
      await expect(toast(page, messages.common.comingSoon)).toBeVisible();
      await take(page, variant, "toast-coming-soon");
    });

    test("account menu of an admin", async ({ page, context, baseURL }) => {
      await openHomepageSignedInAs(page, admin.email);
      await chooseLocale(context, variant, baseURL);
      await openInLocale(page, "/", variant);
      await openMenu(accountButton(page, locale));
      await take(page, variant, "menu-account-admin");
    });
  });
}
