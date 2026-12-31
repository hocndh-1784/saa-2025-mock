import { expect, test } from "@playwright/test";

import { admin, userA } from "../fixtures/synthetic-accounts";
import { seededAccountNumbers } from "../fixtures/synthetic-kudos-states";
import { expectComingSoonAndStay } from "./support/milestone-journey-steps";
import { openGiftOnProfile, openProfileAs, profileFactsOf, profileName } from "./support/profile-page-locators";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import {
  accountButton,
  choicesIn,
  expectFocusRing,
  expectMenuClosed,
  openMenu,
  panelOf,
  tabTo,
  waitForHydration,
} from "./support/shell-locators";

// Screens 54rekaCHG1 (admin menu) and z4sCl3_Qtk (row A.1, Profile). No admin
// screen is specified, so Dashboard keeps the coming-soon toast (D-10).

const adminAccountNumber = 40;

test.use({ viewport: { width: 1440, height: 1024 } });

test.describe("account menu with the profile page", { tag: "@phase-13" }, () => {
  test("the keyboard opens the profile from the menu, where Profile is the current page (PF-7, CM-8)", async ({
    page,
  }) => {
    const { fullName } = await profileFactsOf(seededAccountNumbers.mainDemo);
    await openHomepageSignedInAs(page, userA.email);
    const trigger = accountButton(page);
    await waitForHydration(trigger);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const profile = choicesIn(await panelOf(trigger)).filter({ hasText: "Profile" });
    await expect(profile).not.toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Tab");
    await expectFocusRing(profile);

    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/profile$/);
    await expect(profileName(page, fullName)).toBeVisible();
    const panel = await openMenu(accountButton(page));
    await expect(choicesIn(panel).filter({ hasText: "Profile" })).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expectMenuClosed(accountButton(page), panel);
    await tabTo(page, openGiftOnProfile(page), 20);
    await expectFocusRing(openGiftOnProfile(page));
  });

  // This is also where the toast is seen to close an open menu, now that Profile has a screen.
  test("an admin sees Profile, Dashboard and Logout, and Dashboard shows coming soon and closes the menu (CM-12)", async ({
    page,
  }) => {
    await openHomepageSignedInAs(page, admin.email);
    const trigger = accountButton(page);
    const panel = await openMenu(trigger);
    await expect(choicesIn(panel)).toHaveText(["Profile", "Dashboard", "Logout"]);

    await expectComingSoonAndStay(page, () => choicesIn(panel).filter({ hasText: "Dashboard" }).click());

    await expectMenuClosed(trigger, panel);
    const { fullName } = await profileFactsOf(adminAccountNumber);
    await openProfileAs(page, admin.email, fullName);
  });

  test("the server sends no Dashboard entry to a normal account on its profile (CM-12)", async ({ page }) => {
    const { fullName } = await profileFactsOf(seededAccountNumbers.mainDemo);
    await openProfileAs(page, userA.email, fullName);

    await expect(choicesIn(await openMenu(accountButton(page)))).toHaveText(["Profile", "Logout"]);
    const html = await (await page.request.get("/profile")).text();
    const payload = await (await page.request.get("/profile", { headers: { RSC: "1" } })).text();
    expect(html).toContain(fullName);
    expect(html).not.toContain("Dashboard");
    expect(payload).toContain(fullName);
    expect(payload).not.toContain("Dashboard");
  });
});
