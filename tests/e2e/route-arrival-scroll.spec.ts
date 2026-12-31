import { expect, test, type Page } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { chooseLanguage, clickHydrated } from "./support/milestone-journey-steps";
import { jumpTo, jumpToBottom, scrollTop } from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { header, logoLink, main, navItem, waitForHydration } from "./support/shell-locators";
import { homepageUrl } from "./support/sign-in-as";

// Where a page opens after a route change (CM-9, HP-3, AW-4). The fault these
// tests keep away was found by the Milestone 1 journey: a language change on an
// award anchor left the next page at the scroll position of the previous one.

const account = syntheticAccounts[2];
const awardsUrl = /\/awards$/;

test.use({ viewport: { width: 1440, height: 1024 } });

test.beforeEach(async ({ page }) => {
  await openHomepageSignedInAs(page, account.email);
});

/** On the awards page at an anchor, with the language changed both ways and the page at its bottom. */
async function changeLanguageOnAnAwardAnchor(page: Page): Promise<void> {
  await clickHydrated(main(page).locator('a[href="/awards#best-manager"]').first());
  await expect(page).toHaveURL(/\/awards#best-manager$/);

  await chooseLanguage(page, "EN");
  await chooseLanguage(page, "VN");
  await expect(page).toHaveURL(/\/awards#best-manager$/);

  await jumpToBottom(page);
  expect(await scrollTop(page)).toBeGreaterThan(1000);
}

test("the logo opens the homepage at its top after a language change on an award anchor", async ({ page }) => {
  await changeLanguageOnAnAwardAnchor(page);

  await logoLink(page).click();

  await expect(page).toHaveURL(homepageUrl);
  await expect.poll(() => scrollTop(page)).toBe(0);
});

test("the same holds when the logo is chosen with the keyboard", async ({ page }) => {
  await changeLanguageOnAnAwardAnchor(page);

  await logoLink(page).focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(homepageUrl);
  await expect.poll(() => scrollTop(page)).toBe(0);
});

test("a card opens its award, not the top of the page, after the same language change", async ({ page }) => {
  await changeLanguageOnAnAwardAnchor(page);
  await logoLink(page).click();
  await expect(page).toHaveURL(homepageUrl);
  await expect.poll(() => scrollTop(page)).toBe(0);

  await main(page).locator('a[href="/awards#mvp"]').first().click();

  await expect(page).toHaveURL(/\/awards#mvp$/);
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(1000);
});

test("going back returns to the place the page was left at", async ({ page }) => {
  const awardsLink = navItem(header(page), "Awards Information");
  await waitForHydration(awardsLink);
  await jumpTo(page, 600);

  await awardsLink.click();
  await expect(page).toHaveURL(awardsUrl);
  await expect.poll(() => scrollTop(page)).toBe(0);

  await page.goBack();

  await expect(page).toHaveURL(homepageUrl);
  await expect.poll(() => scrollTop(page)).toBe(600);
});
