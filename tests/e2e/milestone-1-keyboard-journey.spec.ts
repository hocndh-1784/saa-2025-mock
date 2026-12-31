import { expect, test } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import {
  awardMenuEntry,
  expectAwardTitleBelowHeader,
  expectOnlySelectedInAwardMenu,
} from "./support/award-page-locators";
import { expectOutlineRing, shiftTabTo } from "./support/keyboard-walk";
import {
  accountButton,
  bellButton,
  choicesIn,
  closeQuickActionsName,
  comingSoonVi,
  expectArrivalOnKudosBoard,
  expectFocusRing,
  header,
  languageButton,
  navItem,
  panelOf,
  quickActionsButton,
  tabTo,
  toast,
  waitForHydration,
} from "./support/shell-locators";
import { homepageUrl, loginButton } from "./support/sign-in-as";

// Milestone 1 gate, the keyboard pass of the Phase 8 plan (CM-8, CM-13). The
// mouse is never used: every move is Tab, Shift+Tab, Enter or Escape, and the
// place of the focus after each action is part of what is checked, because a
// keyboard user who loses the focus cannot go on.

// This journey ends its session, so no other spec uses this account.
const account = syntheticAccounts[9];

test.use({ viewport: { width: 1440, height: 1024 } });

test("the first flow can be walked with the keyboard alone (CM-8)", { tag: "@phase-11" }, async ({ page }) => {
  test.setTimeout(90_000);

  await test.step("sign in from the login page", async () => {
    await page.goto("/login");
    const login = loginButton(page);
    await tabTo(page, login, 4);
    await expectFocusRing(login);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/auth\/demo-provider$/);
    // The stand-in provider lists two controls and then one button per synthetic account.
    await tabTo(page, page.getByRole("button", { name: account.email, exact: true }), 60);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(homepageUrl);
  });

  await test.step("Sun* Kudos in the header opens the board with Enter, and Back returns to the homepage (CM-1)", async () => {
    const sunKudos = navItem(header(page), "Sun* Kudos");
    await waitForHydration(sunKudos);
    await tabTo(page, sunKudos, 8);
    await expectFocusRing(sunKudos);
    await page.keyboard.press("Enter");

    await expectArrivalOnKudosBoard(page);

    // Back is a control of the browser, not of the page, so no mouse touches the page here either.
    await page.goBack();
    await expect(page).toHaveURL(homepageUrl);
  });

  await test.step("a destination without a screen shows the toast and keeps the focus (CM-1)", async () => {
    const bell = bellButton(page);
    await waitForHydration(bell);
    // Wherever Back left the focus, the bell is at most the fifth stop of the page.
    await tabTo(page, bell, 9);
    await expectFocusRing(bell);
    await page.keyboard.press("Enter");

    await expect(toast(page, comingSoonVi)).toBeVisible();
    await expect(page).toHaveURL(homepageUrl);
    await expect(bell).toBeFocused();
  });

  await test.step("change the language to English and back (CM-2, CM-13)", async () => {
    const language = languageButton(page);
    await tabTo(page, language, 3);
    await expectFocusRing(language);

    await page.keyboard.press("Enter");
    await expect(language).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(language).toHaveAttribute("aria-expanded", "false");
    await expect(language).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(language).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expectFocusRing(choicesIn(await panelOf(language)).nth(1));
    await page.keyboard.press("Enter");
    await expect(language).toHaveText("EN");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(language).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(language).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(language).toHaveText("VN");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(language).toBeFocused();
  });

  await test.step("open the awards page from the header and an award from its menu (AW-2, AW-6)", async () => {
    const awardsInformation = navItem(header(page), "Awards Information");
    await shiftTabTo(page, awardsInformation, 5);
    await expectFocusRing(awardsInformation);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/awards$/);
    await expect(awardsInformation).toHaveAttribute("aria-current", "page");

    const bestManager = awardMenuEntry(page, "Best Manager");
    await waitForHydration(bestManager);
    await tabTo(page, bestManager, 16);
    await expectFocusRing(bestManager);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/awards#best-manager$/);
    await expectAwardTitleBelowHeader(page, "best-manager", "Best Manager");
    await expectOnlySelectedInAwardMenu(page, "Best Manager");
  });

  await test.step("open the floating menu and close it with Escape (CM-11)", async () => {
    const quickActions = quickActionsButton(page);
    await tabTo(page, quickActions, 14);
    await expectOutlineRing(quickActions);
    await page.keyboard.press("Enter");

    const close = page.getByRole("button", { name: closeQuickActionsName, exact: true });
    await expect(close).toBeFocused();
    await expect(navItem(page.locator("body"), "Thể lệ")).toBeVisible();
    await expect(navItem(page.locator("body"), "Viết KUDOS")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(close).toBeHidden();
    await expect(quickActions).toBeFocused();
  });

  await test.step("sign out through the account menu (CM-4, CM-6)", async () => {
    const trigger = accountButton(page);
    await shiftTabTo(page, trigger, 20);
    await expectFocusRing(trigger);
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const logout = (await panelOf(trigger)).getByRole("button", { name: "Logout", exact: true });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(logout).toBeFocused();
    await expectFocusRing(logout);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/login$/);
  });
});
