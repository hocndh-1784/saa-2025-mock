import { expect, type APIResponse, type BrowserContext, type Locator, type Page } from "@playwright/test";

import {
  choicesIn,
  comingSoonVi,
  expectArrivalOnKudosBoard,
  expectMenuClosed,
  header,
  headerLinkNames,
  languageButton,
  navItem,
  openMenu,
  toast,
  waitForHydration,
} from "./shell-locators";

export type LanguageCode = "VN" | "EN";

const redirectStatuses = [302, 303, 307, 308];

export const localeCookieOf = async (context: BrowserContext) =>
  (await context.cookies()).find((cookie) => cookie.name === "NEXT_LOCALE")?.value;

export async function chooseLanguage(page: Page, code: LanguageCode): Promise<void> {
  const trigger = languageButton(page);
  const panel = await openMenu(trigger);
  await choicesIn(panel).filter({ hasText: code }).click();
  await expect(trigger).toHaveText(code);
  await expectMenuClosed(trigger, panel);
  await expect(page.locator("html")).toHaveAttribute("lang", code === "EN" ? "en" : "vi");
}

export async function expectCurrentHeaderLink(
  page: Page,
  current: "About SAA 2025" | "Awards Information",
): Promise<void> {
  for (const name of headerLinkNames) {
    const entry = navItem(header(page), name);
    if (name === current) {
      await expect(entry).toHaveAttribute("aria-current", "page");
    } else {
      await expect(entry).not.toHaveAttribute("aria-current", "page");
    }
  }
}

/** A destination without a screen: the toast shows, the address stays, the toast goes away. */
export async function expectComingSoonAndStay(
  page: Page,
  choose: () => Promise<void>,
  text = comingSoonVi,
): Promise<void> {
  const addressBefore = page.url();
  await choose();
  await expect(toast(page, text)).toBeVisible();
  expect(page.url()).toBe(addressBefore);
  await expect(toast(page, text)).toBeHidden({ timeout: 6000 });
}

/** A destination that leads to the Sun* Kudos board: it opens, and Back returns to the page it was chosen on. */
export async function expectKudosBoardAndGoBack(page: Page, choose: () => Promise<void>): Promise<void> {
  const addressBefore = page.url();
  await choose();
  await expectArrivalOnKudosBoard(page);
  await page.goBack();
  await expect(page).toHaveURL(addressBefore);
}

export async function clickHydrated(target: Locator): Promise<void> {
  await waitForHydration(target);
  await target.click();
}

/** The response is a redirect to the login page, read without following it. */
export function expectRedirectToLogin(response: APIResponse, baseURL: string, reason: string): void {
  expect(redirectStatuses, reason).toContain(response.status());
  expect(new URL(response.headers()["location"] ?? "/no-location-header", baseURL).pathname, reason).toBe("/login");
}
