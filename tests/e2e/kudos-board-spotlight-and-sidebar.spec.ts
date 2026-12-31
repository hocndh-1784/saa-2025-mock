import { expect, test } from "@playwright/test";

import { userA } from "../fixtures/synthetic-accounts";
import {
  seededPrizeRows,
  seededPrizeTenNewestAccounts,
  seededStarLevelTenNewest,
  seededStats,
} from "../fixtures/synthetic-kudos-activity-states";
import { seededAccountNumbers } from "../fixtures/synthetic-kudos-states";
import {
  boardTexts,
  openGiftButton,
  panZoomToggle,
  sidebar,
  sidebarListItems,
  spotlightNode,
  spotlightSearch,
  spotlightSection,
  starsOf,
  statLabels,
  statRow,
} from "./support/kudos-board-locators";
import { viewer } from "./support/kudos-board-own-rows";
import { fullNameOfAccount, livePublishedKudosCount, seededNamePattern } from "./support/kudos-board-seed-facts";
import { boardViewport, openBoardAs } from "./support/kudos-board-steps";
import { expectComingSoonAndStay } from "./support/milestone-journey-steps";
import { waitForHydration } from "./support/shell-locators";

// Screen MaZUn5xHXZ, rows B.6, B.7 and D. A-10 and A-11 are provisional defaults:
// a canvas of receiver names where a search marks the matching name, a gift
// list read from the seeded prize rows, and a star-level list that no spec row
// describes. No spec in this run changes the kudos, hearts or boxes of account 1,
// or the boxes of account 29, the viewer of the tests that write rows.

test.use({ viewport: boardViewport });

const mainDemo = seededAccountNumbers.mainDemo;
const receiverWithNode = seededAccountNumbers.nineKudosReceived;

test.describe("Sun* Kudos board: Spotlight and sidebar", { tag: "@phase-11" }, () => {
  // Hidden kudos are not counted (KB-23). Other specs add and remove kudos, so the number is read at each try.
  test("Spotlight shows its heading and the number of published kudos (KB-19, KB-23)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(spotlightSection(page)).toBeVisible();

    await expect(async () => {
      const total = await livePublishedKudosCount();
      await page.reload();
      await expect(spotlightSection(page).getByText(`${total} KUDOS`, { exact: true })).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
  });

  test("Spotlight names the receivers, and a click on a name shows coming soon (KB-19, KB-20, A-11)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const node = spotlightNode(page, await fullNameOfAccount(receiverWithNode));
    await expect(node).toBeVisible();
    const neverReceived = await fullNameOfAccount(seededAccountNumbers.noActivity);
    await expect(spotlightSection(page).getByText(neverReceived)).toHaveCount(0);
    await waitForHydration(node);

    await expectComingSoonAndStay(page, () => node.click());
  });

  test("the Pan/Zoom button switches between its two modes (KB-19)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    const toggle = panZoomToggle(page);
    await expect(toggle).toHaveAttribute("aria-pressed", /^(true|false)$/);
    const before = await toggle.getAttribute("aria-pressed");
    const after = before === "true" ? "false" : "true";
    await waitForHydration(toggle);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", after);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", before ?? "");
  });

  test("the Spotlight search takes 100 characters and marks the matching name on Enter (KB-19, A-11)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const search = spotlightSearch(page);
    await expect(search).toHaveAttribute("maxlength", "100");
    const match = spotlightNode(page, await fullNameOfAccount(receiverWithNode));
    const other = spotlightNode(page, await fullNameOfAccount(seededAccountNumbers.secondUser));
    await expect(match).not.toHaveAttribute("aria-current", "true");
    await waitForHydration(search);

    await search.fill(await fullNameOfAccount(receiverWithNode));
    await search.press("Enter");

    await expect(match).toHaveAttribute("aria-current", "true");
    await expect(other).not.toHaveAttribute("aria-current", "true");
  });

  test("the sidebar shows the viewer's five numbers and an enabled Mở quà (KB-16, A-09)", async ({ page }) => {
    const stats = seededStats[mainDemo];
    await openBoardAs(page, userA.email);

    await expect(statRow(page, statLabels.kudosReceived, stats.kudosReceived)).toBeVisible();
    await expect(statRow(page, statLabels.kudosSent, stats.kudosSent)).toBeVisible();
    await expect(statRow(page, statLabels.heartsReceived, stats.heartsReceived)).toBeVisible();
    await expect(statRow(page, statLabels.boxesOpened, stats.boxesOpened)).toBeVisible();
    await expect(statRow(page, statLabels.boxesUnopened, stats.boxesUnopened)).toBeVisible();
    expect(stats.boxesUnopened).toBeGreaterThan(0);
    await expect(openGiftButton(page)).toBeEnabled();
  });

  // Account 29 owns no secret box in the seed, and nothing in the app creates one (OQ-03).
  test("Mở quà is disabled for an account with no unopened box (KB-16, A-09)", async ({ page }) => {
    await openBoardAs(page, viewer.email);

    await expect(statRow(page, statLabels.boxesUnopened, 0)).toBeVisible();
    await expect(openGiftButton(page)).toBeDisabled();
  });

  test("the gift list holds the ten newest prize rows, newest first (KB-17, A-10)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(sidebar(page).getByText(boardTexts.giftList)).toBeVisible();
    const rows = sidebarListItems(page, boardTexts.giftList);

    await expect(rows).toHaveCount(seededPrizeTenNewestAccounts.length);
    for (const [index, account] of seededPrizeTenNewestAccounts.entries()) {
      const description = seededPrizeRows.find((row) => row.account === account)?.description ?? "";
      await expect(rows.nth(index)).toContainText(seededNamePattern(account));
      await expect(rows.nth(index)).toContainText(description);
    }
  });

  test("the star-level list holds the ten newest changes, newest first (KB-18, A-10, provisional)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(sidebar(page).getByText(boardTexts.starList)).toBeVisible();
    const rows = sidebarListItems(page, boardTexts.starList);

    await expect(rows).toHaveCount(seededStarLevelTenNewest.length);
    for (const [index, [account, level]] of seededStarLevelTenNewest.entries()) {
      await expect(rows.nth(index)).toContainText(seededNamePattern(account));
      await expect(starsOf(rows.nth(index), level)).toHaveCount(1);
    }
  });
});
