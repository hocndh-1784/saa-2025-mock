import { expect, test, type Locator, type Page } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { bottomOf, boxOf, expectColour, expectNear, rightOf } from "./support/layout-box";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { jumpTo, jumpToBottom, scrollTop } from "./support/page-scroll";
import { profileFactsOf, profileName } from "./support/profile-page-locators";
import { openRulesPanel } from "./support/rules-panel-locators";
import {
  accountButton,
  bellButton,
  choicesIn,
  closeQuickActionsName,
  comingSoonEn,
  comingSoonVi,
  copyrightVi,
  expectArrivalOnKudosBoard,
  expectComposeModalOpen,
  expectFocusRing,
  expectMenuClosed,
  footer,
  footerLinkNames,
  header,
  headerLinkNames,
  languageButton,
  logoLink,
  logoName,
  navItem,
  openMenu,
  panelOf,
  provisionalNoticeText,
  quickActionsButton,
  tabTo,
  toast,
  waitForHydration,
} from "./support/shell-locators";
import { homepageUrl, signInAs } from "./support/sign-in-as";

// Shell rows of screen i87tDx10uM (A1 to A1.8, 6, 7 to 7.5), menus hUyaaugye2
// and z4sCl3_Qtk, floating button _hphd32jN2 and Sv7DFwBw1h.

const account = syntheticAccounts[2];
// Signing out ends a session, so that test signs in on its own account.
const accountThatSignsOut = syntheticAccounts[6];
const awardsUrl = /\/awards$/;
const emptyGutter = { x: 20, y: 400 };

test.use({ viewport: { width: 1440, height: 1024 } });

test.beforeEach(async ({ page }) => {
  await openHomepageSignedInAs(page, account.email);
});

const quickAction = (page: Page, name: string) => navItem(page.locator("body"), name);
const closeQuickActions = (page: Page) => page.getByRole("button", { name: closeQuickActionsName, exact: true });

async function leftEdgesOf(items: Locator[]): Promise<number[]> {
  const edges: number[] = [];
  for (const item of items) {
    edges.push((await boxOf(item)).x);
  }
  return edges;
}

function expectStrictlyIncreasing(values: number[]): void {
  for (let index = 1; index < values.length; index += 1) {
    expect(values[index]).toBeGreaterThan(values[index - 1]);
  }
}

async function expectComingSoon(page: Page, url: RegExp, text = comingSoonVi): Promise<void> {
  await expect(toast(page, text)).toBeVisible();
  await expect(page).toHaveURL(url);
}

test.describe("header (CM-9)", () => {
  test("holds the logo, three links, the bell, the language button and the avatar in that order", async ({ page }) => {
    const bar = header(page);

    const edges = await leftEdgesOf([
      logoLink(page),
      ...headerLinkNames.map((name) => navItem(bar, name)),
      bellButton(page),
      languageButton(page),
      accountButton(page),
    ]);

    expectStrictlyIncreasing(edges);
    await expect(bar.getByRole("img", { name: logoName, exact: true })).toBeVisible();
    await expect(page.getByText(provisionalNoticeText)).toHaveCount(0);
  });

  test("is an 80px bar in the header colour across the top", async ({ page }) => {
    const bar = await boxOf(header(page));

    expectNear(bar.x, 0);
    expectNear(bar.y, 0);
    expectNear(bar.width, 1440);
    expectNear(bar.height, 80);
    await expectColour(header(page), "background-color", [16, 20, 23, 204]);
  });

  test("stays at the top while the page scrolls", async ({ page }) => {
    await expect(header(page)).toBeVisible();

    await jumpToBottom(page);

    expect(await scrollTop(page)).toBeGreaterThan(0);
    expectNear((await boxOf(header(page))).y, 0);
    await expect(logoLink(page)).toBeInViewport();
  });

  test("marks About SAA 2025 as the current page on the homepage and nothing else", async ({ page }) => {
    const bar = header(page);

    await expect(navItem(bar, "About SAA 2025")).toHaveAttribute("aria-current", "page");
    await expect(navItem(bar, "Awards Information")).not.toHaveAttribute("aria-current", "page");
    await expect(navItem(bar, "Sun* Kudos")).not.toHaveAttribute("aria-current", "page");
  });

  test("marks Awards Information as the current page on the awards page and nothing else", async ({ page }) => {
    await page.goto("/awards");
    const bar = header(page);

    await expect(navItem(bar, "Awards Information")).toHaveAttribute("aria-current", "page");
    await expect(navItem(bar, "About SAA 2025")).not.toHaveAttribute("aria-current", "page");
    await expect(navItem(bar, "Sun* Kudos")).not.toHaveAttribute("aria-current", "page");
  });

  test("the logo leads from another page to the top of the homepage", async ({ page }) => {
    await page.goto("/awards");
    await expect(logoLink(page)).toBeVisible();
    await jumpTo(page, 600);

    await logoLink(page).click();

    await expect(page).toHaveURL(homepageUrl);
    await expect.poll(() => scrollTop(page)).toBe(0);
  });

  test("the logo scrolls the homepage back to the top", async ({ page }) => {
    await waitForHydration(logoLink(page));
    await jumpTo(page, 600);
    expect(await scrollTop(page)).toBeGreaterThan(0);

    await logoLink(page).click();

    await expect.poll(() => scrollTop(page)).toBe(0);
    await expect(page).toHaveURL(homepageUrl);
  });

  test("the bell carries no counter and announces coming soon", async ({ page }) => {
    const bell = bellButton(page);
    await waitForHydration(bell);

    await expect(bell).toHaveText("");
    await bell.click();

    await expectComingSoon(page, homepageUrl);
  });
});

test.describe("navigation rule (CM-1)", () => {
  test("a link to another page goes there", async ({ page }) => {
    await expect(navItem(header(page), "Awards Information")).toBeVisible();

    await navItem(header(page), "Awards Information").click();

    await expect(page).toHaveURL(awardsUrl);
    await expect(navItem(header(page), "Awards Information")).toHaveAttribute("aria-current", "page");
  });

  test("the link of the current page scrolls to the top and stays on the page", async ({ page }) => {
    const current = navItem(header(page), "About SAA 2025");
    await waitForHydration(current);
    await jumpTo(page, 600);
    expect(await scrollTop(page)).toBeGreaterThan(0);

    await current.click();

    await expect.poll(() => scrollTop(page)).toBe(0);
    await expect(page).toHaveURL(homepageUrl);
  });

  test("a destination without a screen shows the toast, does not navigate, and the toast goes away", async ({
    page,
  }) => {
    const bell = bellButton(page);
    await waitForHydration(bell);

    await bell.click();

    await expectComingSoon(page, homepageUrl);
    await expect(toast(page, comingSoonVi)).toBeHidden({ timeout: 6000 });
    await expect(page).toHaveURL(homepageUrl);
  });

  test("Sun* Kudos in the header opens the board", { tag: "@phase-11" }, async ({ page }) => {
    const kudos = navItem(header(page), "Sun* Kudos");
    await waitForHydration(kudos);

    await kudos.click();

    await expectArrivalOnKudosBoard(page);
  });

  test("the toast is in English after the language changes", async ({ page }) => {
    const panel = await openMenu(languageButton(page));
    await choicesIn(panel).filter({ hasText: "EN" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await bellButton(page, "en").click();

    await expect(toast(page, comingSoonEn)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: comingSoonVi })).toHaveCount(0);
  });

  test("Profile in the account menu opens the own profile and closes the menu", { tag: "@phase-13" }, async ({ page }) => {
    const { fullName } = await profileFactsOf(3);
    const trigger = accountButton(page);
    const panel = await openMenu(trigger);

    await choicesIn(panel).filter({ hasText: "Profile" }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(profileName(page, fullName)).toBeVisible();
    await expectMenuClosed(trigger, panel);
  });
});

test.describe("language menu (CM-2)", () => {
  test("offers exactly VN and EN", async ({ page }) => {
    const panel = await openMenu(languageButton(page));

    await expect(choicesIn(panel)).toHaveText(["VN", "EN"]);
  });

  test("choosing a language changes the text, closes the menu and updates the flag and the code", async ({ page }) => {
    const trigger = languageButton(page);
    const flag = trigger.locator("img, svg").first();
    await expect(trigger).toHaveText("VN");
    const vietnameseFlag = await flag.evaluate((element) => element.outerHTML);

    let panel = await openMenu(trigger);
    await choicesIn(panel).filter({ hasText: "EN" }).click();

    await expect(trigger).toHaveText("EN");
    await expectMenuClosed(trigger, panel);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(footer(page).getByText(copyrightVi)).toHaveCount(0);
    expect(await flag.evaluate((element) => element.outerHTML)).not.toBe(vietnameseFlag);

    panel = await openMenu(trigger);
    await choicesIn(panel).filter({ hasText: "VN" }).click();

    await expect(trigger).toHaveText("VN");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(footer(page).getByText(copyrightVi, { exact: true })).toBeVisible();
    expect(await flag.evaluate((element) => element.outerHTML)).toBe(vietnameseFlag);
  });

  test("closes on a second click, on a click outside and on Esc without changing the language (CM-13)", async ({
    page,
  }) => {
    const trigger = languageButton(page);

    let panel = await openMenu(trigger);
    await trigger.click();
    await expectMenuClosed(trigger, panel);

    panel = await openMenu(trigger);
    await page.mouse.click(emptyGutter.x, emptyGutter.y);
    await expectMenuClosed(trigger, panel);

    panel = await openMenu(trigger);
    await page.keyboard.press("Escape");
    await expectMenuClosed(trigger, panel);
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveText("VN");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });
});

test.describe("account menu (CM-4, CM-5)", () => {
  test("is closed at first and hides Logout", async ({ page }) => {
    await expect(accountButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("button", { name: "Logout", exact: true })).toBeHidden();
    await expect(page.getByText("Dashboard")).toHaveCount(0);
  });

  test("shows exactly Profile and Logout for a normal account", async ({ page }) => {
    const panel = await openMenu(accountButton(page));

    await expect(choicesIn(panel)).toHaveText(["Profile", "Logout"]);
    await expect(page.getByText("Dashboard")).toHaveCount(0);
  });

  test("opens and closes on the avatar, and closes on a click outside", async ({ page }) => {
    const trigger = accountButton(page);

    let panel = await openMenu(trigger);
    await trigger.click();
    await expectMenuClosed(trigger, panel);

    panel = await openMenu(trigger);
    await page.mouse.click(emptyGutter.x, emptyGutter.y);
    await expectMenuClosed(trigger, panel);
    await expect(page).toHaveURL(homepageUrl);
  });

  test("closes on Esc and gives the focus back (CM-13)", async ({ page }) => {
    const trigger = accountButton(page);
    const panel = await openMenu(trigger);

    await page.keyboard.press("Escape");

    await expectMenuClosed(trigger, panel);
    await expect(trigger).toBeFocused();
  });

  test("Logout in the menu ends the session and the homepage is guarded again (CM-6)", async ({ page }) => {
    await page.context().clearCookies();
    await signInAs(page, accountThatSignsOut.email);
    const panel = await openMenu(accountButton(page));

    await panel.getByRole("button", { name: "Logout", exact: true }).click();

    await expect(page).toHaveURL(/\/login$/);
    const homepage = await page.request.get("/", { maxRedirects: 0 });
    expect([302, 303, 307, 308]).toContain(homepage.status());
    expect(new URL(homepage.headers()["location"] ?? "", page.url()).pathname).toBe("/login");
  });
});

test.describe("keyboard (CM-8)", () => {
  test("Tab walks the header in reading order and every stop shows a focus ring", async ({ page }) => {
    await page.goto("/");
    const bar = header(page);
    const stops = [
      logoLink(page),
      ...headerLinkNames.map((name) => navItem(bar, name)),
      bellButton(page),
      languageButton(page),
      accountButton(page),
    ];

    for (const stop of stops) {
      await tabTo(page, stop);
      await expectFocusRing(stop);
    }
  });

  test("the account menu opens with Enter and its items are reached with Tab", async ({ page }) => {
    const trigger = accountButton(page);
    await waitForHydration(trigger);
    await trigger.focus();

    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const choices = choicesIn(await panelOf(trigger));

    await page.keyboard.press("Tab");
    await expectFocusRing(choices.nth(0));
    await page.keyboard.press("Tab");
    await expectFocusRing(choices.nth(1));
    await expect(choices.nth(1)).toHaveText("Logout");
  });

  test("the language is changed with the keyboard alone", async ({ page }) => {
    const trigger = languageButton(page);
    await waitForHydration(trigger);
    await trigger.focus();

    await page.keyboard.press("Space");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");

    await expect(trigger).toHaveText("EN");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("footer (CM-10)", () => {
  test("holds the logo, four entries in order and the copyright line", async ({ page }) => {
    const bottom = footer(page);

    await expect(bottom.getByRole("img", { name: logoName, exact: true })).toBeVisible();
    const edges = await leftEdgesOf([
      bottom.getByRole("img", { name: logoName, exact: true }),
      ...footerLinkNames.map((name) => navItem(bottom, name)),
      bottom.getByText(copyrightVi, { exact: true }),
    ]);
    expectStrictlyIncreasing(edges);
  });

  test("Awards Information goes to the awards page", async ({ page }) => {
    await expect(navItem(footer(page), "Awards Information")).toBeVisible();

    await navItem(footer(page), "Awards Information").click();

    await expect(page).toHaveURL(awardsUrl);
  });

  test("About SAA 2025 on the homepage scrolls to the top", async ({ page }) => {
    const current = navItem(footer(page), "About SAA 2025");
    await waitForHydration(current);
    await current.scrollIntoViewIfNeeded();
    expect(await scrollTop(page)).toBeGreaterThan(0);

    await current.click();

    await expect.poll(() => scrollTop(page)).toBe(0);
    await expect(page).toHaveURL(homepageUrl);
  });

  for (const name of ["Tiêu chuẩn chung"]) {
    test(`${name} announces coming soon and stays on the page`, async ({ page }) => {
      const entry = navItem(footer(page), name);
      await waitForHydration(entry);

      await entry.click();

      await expectComingSoon(page, homepageUrl);
    });
  }

  test("Sun* Kudos opens the board", { tag: "@phase-11" }, async ({ page }) => {
    const entry = navItem(footer(page), "Sun* Kudos");
    await waitForHydration(entry);

    await entry.click();

    await expectArrivalOnKudosBoard(page);
  });
});

test.describe("floating button (CM-11, A-01)", () => {
  for (const path of ["/", "/awards"]) {
    test(`sits at the bottom right of ${path} at 105x64 and does not move when the page scrolls`, async ({ page }) => {
      await page.goto(path);
      const button = quickActionsButton(page);
      const atTop = await boxOf(button);

      expectNear(atTop.width, 105);
      expectNear(atTop.height, 64);
      expect(atTop.x).toBeGreaterThan(1440 / 2);
      expect(atTop.y).toBeGreaterThan(1024 / 2);
      expect(rightOf(atTop)).toBeLessThanOrEqual(1440);
      expect(bottomOf(atTop)).toBeLessThanOrEqual(1024);

      await jumpToBottom(page);
      expect(await scrollTop(page)).toBeGreaterThan(0);
      const afterScroll = await boxOf(button);
      expectNear(afterScroll.x, atTop.x);
      expectNear(afterScroll.y, atTop.y);
    });
  }

  test("opens Thể lệ and Viết KUDOS with a close button, and the close button collapses it", async ({ page }) => {
    const button = quickActionsButton(page);
    await waitForHydration(button);
    await expect(quickAction(page, "Thể lệ")).toBeHidden();
    await expect(quickAction(page, "Viết KUDOS")).toBeHidden();

    await button.click();

    await expect(quickAction(page, "Thể lệ")).toBeVisible();
    await expect(quickAction(page, "Viết KUDOS")).toBeVisible();
    const close = await boxOf(closeQuickActions(page));
    expectNear(close.width, 56);
    expectNear(close.height, 56);

    await closeQuickActions(page).click();

    await expect(quickAction(page, "Thể lệ")).toBeHidden();
    await expect(quickAction(page, "Viết KUDOS")).toBeHidden();
    await expect(closeQuickActions(page)).toBeHidden();
    await expect(button).toBeVisible();
  });

  test("Thể lệ opens the rules panel and the address stays", { tag: "@phase-14" }, async ({ page }) => {
    await openRulesPanel(page);

    await expect(page).toHaveURL(homepageUrl);
  });

  test("Viết KUDOS opens the compose modal and the address stays", { tag: "@phase-12" }, async ({ page }) => {
    const button = quickActionsButton(page);
    await waitForHydration(button);
    await button.click();
    const addressBefore = page.url();

    await quickAction(page, "Viết KUDOS").click();

    await expectComposeModalOpen(page, addressBefore);
    await expect(page).toHaveURL(homepageUrl);
  });

  test("Viết KUDOS opens the compose modal on the awards page too", { tag: "@phase-12" }, async ({ page }) => {
    await page.goto("/awards");
    const button = quickActionsButton(page);
    await waitForHydration(button);
    await button.click();
    const addressBefore = page.url();

    await quickAction(page, "Viết KUDOS").click();

    await expectComposeModalOpen(page, addressBefore);
    await expect(page).toHaveURL(awardsUrl);
  });
});
