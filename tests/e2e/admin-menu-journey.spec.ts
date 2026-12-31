import { expect, test } from "@playwright/test";

import { admin } from "../fixtures/synthetic-accounts";
import { openProfileFromMenu } from "./support/milestone-2-journey-data";
import { clickHydrated, expectComingSoonAndStay, expectRedirectToLogin } from "./support/milestone-journey-steps";
import { profileFactsOf, profileName } from "./support/profile-page-locators";
import {
  accountButton,
  choicesIn,
  expectArrivalOnKudosBoard,
  expectMenuClosed,
  header,
  navItem,
  openMenu,
} from "./support/shell-locators";
import { loginButton, signInAs } from "./support/sign-in-as";

// Milestone 2 gate, F17.2 (CM-12). One admin walks the pages with one session.
// No admin screen is specified, so Dashboard shows the coming-soon toast on
// every page (D-10). The test signs in by itself: Logout ends only the session
// of this browser, so the stored session of the other admin test stays valid.

const adminAccountNumber = 40;

test.use({ viewport: { width: 1440, height: 1024 } });

test("an admin has Dashboard on every page, finds coming soon behind it, and signs out (F17.2, CM-12)", {
  tag: "@phase-17",
}, async ({ page, baseURL }) => {
  if (!baseURL) {
    throw new Error("The Playwright config sets no baseURL.");
  }
  test.setTimeout(90_000);
  const { fullName } = await profileFactsOf(adminAccountNumber);

  const expectAdminMenu = async (where: string) => {
    const trigger = accountButton(page);
    const panel = await openMenu(trigger);
    await expect(choicesIn(panel), where).toHaveText(["Profile", "Dashboard", "Logout"]);
    await expectComingSoonAndStay(page, () => choicesIn(panel).filter({ hasText: "Dashboard" }).click());
    await expectMenuClosed(trigger, panel);
  };

  await test.step("on the homepage after the sign-in", async () => {
    await signInAs(page, admin.email);
    await expectAdminMenu("the homepage");
  });

  await test.step("on the board, reached from the header", async () => {
    await clickHydrated(navItem(header(page), "Sun* Kudos"));
    await expectArrivalOnKudosBoard(page);
    await expectAdminMenu("the board");
  });

  await test.step("on the admin's own profile, and still after a reload", async () => {
    await openProfileFromMenu(page);
    await expect(profileName(page, fullName)).toBeVisible();
    await expectAdminMenu("the profile");
    await page.reload();
    await expect(profileName(page, fullName)).toBeVisible();
    await expect(choicesIn(await openMenu(accountButton(page)))).toHaveText(["Profile", "Dashboard", "Logout"]);
  });

  await test.step("Logout from the open menu ends the session", async () => {
    await page.getByRole("button", { name: "Logout", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginButton(page)).toBeEnabled();
    for (const path of ["/", "/profile"]) {
      expectRedirectToLogin(await page.request.get(path, { maxRedirects: 0 }), baseURL, `${path} after Logout`);
    }
  });
});
