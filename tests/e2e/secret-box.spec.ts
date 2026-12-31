import { expect, test, type Page } from "@playwright/test";

import viMessages from "../../messages/vi.json";
import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { seededAccountNumbers } from "../fixtures/synthetic-kudos-states";
import { isModal } from "./support/kudo-compose-locators";
import { openGiftButton, statLabels, statRow } from "./support/kudos-board-locators";
import { boardViewport, failServerActions, holdServerActions, openBoardAs } from "./support/kudos-board-steps";
import { boxOf, rightOf } from "./support/layout-box";
import { hasSidewaysScroll } from "./support/page-scroll";
import {
  badgeSlot,
  openGiftOnProfile,
  openProfileAs,
  profileFactsOf,
  profileStatRow,
} from "./support/profile-page-locators";
import {
  boxButton,
  boxCount,
  closeSecretBox,
  openSecretBoxDialog,
  openSeededBoxElsewhere,
  receivedBadge,
  resetOwnBoxes,
  secretBoxDialog,
  secretBoxTexts,
  storedBoxes,
} from "./support/secret-box-locators";
import { waitForHydration } from "./support/shell-locators";
import { textsOutsideThePage } from "./support/text-outside-page";

// Screen J3-4YFIpMM. Account 5 owns one unopened box in the seed and no other
// spec reads its boxes. Every opening below is a real write to the local
// database; each test starts from a known state and the last hook restores the seed.

const owner = syntheticAccounts[seededAccountNumbers.singleBoxOwner - 1];

const openFromBoard = async (page: Page) => {
  await openBoardAs(page, owner.email);
  return openSecretBoxDialog(page, openGiftButton(page));
};

// The tests share the boxes of one account, so they run in order on one worker.
test.describe.configure({ mode: "default" });
test.use({ viewport: boardViewport });

test.describe("secret box modal", { tag: "@phase-15" }, () => {
  test.beforeEach(async () => {
    await resetOwnBoxes(1);
  });

  test.afterAll(async () => {
    await resetOwnBoxes(1);
  });

  test("before opening it shows the title, the instruction, the box and the count, and opens nothing by itself (SB-1)", async ({
    page,
  }) => {
    const dialog = await openFromBoard(page);

    expect(await isModal(dialog)).toBe(true);
    await expect(dialog.getByRole("heading", { name: secretBoxTexts.titleBefore, exact: true })).toBeVisible();
    await expect(dialog.getByText(secretBoxTexts.instructionBefore, { exact: true })).toBeVisible();
    await expect(boxButton(dialog)).toBeEnabled();
    await expect(boxButton(dialog).locator("img, svg").first()).toBeVisible();
    await expect(boxCount(dialog, 1)).toBeVisible();
    await expect(receivedBadge(dialog)).toHaveCount(0);
    expect(await storedBoxes()).toEqual({ unopened: 1, badges: [] });
  });

  test("a click opens one box and shows the badge the server gave, with one box left to open (SB-2)", async ({ page }) => {
    await resetOwnBoxes(2);
    const dialog = await openFromBoard(page);
    await expect(boxCount(dialog, 2)).toBeVisible();

    await boxButton(dialog).click();

    await expect(dialog.getByRole("heading", { name: secretBoxTexts.titleAfter, exact: true })).toBeVisible();
    await expect(dialog.getByText(secretBoxTexts.instructionAfter, { exact: true })).toBeVisible();
    await expect(boxCount(dialog, 1)).toBeVisible();
    const stored = await storedBoxes();
    expect(stored.unopened).toBe(1);
    expect(stored.badges).toHaveLength(1);
    await expect(receivedBadge(dialog)).toHaveCount(1);
    await expect(dialog.getByRole("img", { name: stored.badges[0], exact: true })).toBeVisible();
  });

  // Two boxes, so a second request would find one to open and could not hide behind the server's refusal.
  test("clicks on the box while it is opening open no second box (SB-2)", async ({ page }) => {
    await resetOwnBoxes(2);
    const dialog = await openFromBoard(page);
    const actions = await holdServerActions(page);

    await boxButton(dialog).dblclick();
    await expect.poll(actions.held).toBe(1);
    await boxButton(dialog).click({ force: true });
    actions.release();

    await expect(boxCount(dialog, 1)).toBeVisible();
    // Next sends one action at a time, so a second one would leave only now. Several reads give it the time to land.
    const unopenedReads: number[] = [];
    await expect
      .poll(async () => unopenedReads.push((await storedBoxes()).unopened), { intervals: [250], timeout: 15_000 })
      .toBeGreaterThanOrEqual(6);
    expect(unopenedReads, "one box was opened and no other after it").toEqual(unopenedReads.map(() => 1));
    expect(actions.held(), "one request left the page").toBe(1);
  });

  test("after the last box the instruction goes, the box is inert and the sidebar behind is up to date (SB-3, SB-6)", async ({
    page,
  }) => {
    const dialog = await openFromBoard(page);
    await boxButton(dialog).click();
    await expect(receivedBadge(dialog)).toHaveCount(1);

    await expect(boxCount(dialog, 0)).toBeVisible();
    await expect(dialog.getByText(secretBoxTexts.instructionBefore, { exact: true })).toHaveCount(0);
    await expect(dialog.getByText(secretBoxTexts.instructionAfter, { exact: true })).toHaveCount(0);
    await expect(boxButton(dialog)).toBeDisabled();

    await closeSecretBox(dialog).click();

    await expect(dialog).toBeHidden();
    await expect(statRow(page, statLabels.boxesOpened, 1)).toBeVisible();
    await expect(statRow(page, statLabels.boxesUnopened, 0)).toBeVisible();
    await expect(openGiftButton(page)).toBeDisabled();
  });

  test("on the profile the new badge and both counts are there when the modal closes (PF-4, PF-8, SB-6)", async ({
    page,
  }) => {
    const { fullName } = await profileFactsOf(seededAccountNumbers.singleBoxOwner);
    await openProfileAs(page, owner.email, fullName);
    await expect(profileStatRow(page, statLabels.boxesUnopened, 1)).toBeVisible();
    const dialog = await openSecretBoxDialog(page, openGiftOnProfile(page));
    await boxButton(dialog).click();
    await expect(receivedBadge(dialog)).toHaveCount(1);
    const [badge] = (await storedBoxes()).badges;

    await closeSecretBox(dialog).click();

    await expect(dialog).toBeHidden();
    await expect(badgeSlot(page, badge)).toHaveAttribute("data-collected", "true");
    await expect(profileStatRow(page, statLabels.boxesOpened, 1)).toBeVisible();
    await expect(profileStatRow(page, statLabels.boxesUnopened, 0)).toBeVisible();
    await expect(openGiftOnProfile(page)).toBeDisabled();
  });

  test("a box already opened in another tab gives the empty state and no badge (SB-3, no_unopened_box)", async ({
    page,
  }) => {
    const dialog = await openFromBoard(page);
    await openSeededBoxElsewhere();

    await boxButton(dialog).click();

    await expect(boxCount(dialog, 0)).toBeVisible();
    await expect(boxButton(dialog)).toBeDisabled();
    await expect(dialog.getByText(secretBoxTexts.titleAfter, { exact: true })).toHaveCount(0);
    await expect(receivedBadge(dialog)).toHaveCount(0);
    expect((await storedBoxes()).badges).toHaveLength(1);
  });

  test("a lost connection shows the error, opens nothing, and the next click works (SB-2)", async ({ page }) => {
    const dialog = await openFromBoard(page);
    const connection = await failServerActions(page);
    await boxButton(dialog).click();

    await expect(dialog.getByRole("alert")).toContainText(viMessages.errors.unexpected);
    expect(connection.failed()).toBe(1);
    await expect(boxCount(dialog, 1)).toBeVisible();
    expect((await storedBoxes()).unopened).toBe(1);

    await page.unrouteAll({ behavior: "wait" });
    await boxButton(dialog).click();
    await expect(receivedBadge(dialog)).toHaveCount(1);
    await expect(dialog.getByRole("alert")).toHaveCount(0);
  });

  test("the keyboard opens the modal and a box, stays inside, and Esc gives the focus back (CM-8)", async ({ page }) => {
    await resetOwnBoxes(2);
    await openBoardAs(page, owner.email);
    const gift = openGiftButton(page);
    await waitForHydration(gift);
    await gift.focus();
    await page.keyboard.press("Enter");
    const dialog = secretBoxDialog(page);
    await expect(dialog).toBeVisible();
    const focusIsInside = () => dialog.evaluate((element) => element.contains(document.activeElement));
    await expect.poll(focusIsInside).toBe(true);
    for (let stop = 1; stop <= 4; stop += 1) {
      await page.keyboard.press("Tab");
      expect(await focusIsInside(), `inside after Tab number ${stop}`).toBe(true);
    }

    await boxButton(dialog).focus();
    await page.keyboard.press("Enter");
    await expect(receivedBadge(dialog)).toHaveCount(1);
    await expect.poll(focusIsInside, "the focus is not lost while the box opens").toBe(true);
    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(gift).toBeFocused();
  });

  test("fits a 375px window (SB-1)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const dialog = await openFromBoard(page);

    for (const control of [boxButton(dialog), closeSecretBox(dialog)]) {
      await control.scrollIntoViewIfNeeded();
      const box = await boxOf(control);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(rightOf(box)).toBeLessThanOrEqual(375);
    }
    expect(await hasSidewaysScroll(page)).toBe(false);
    expect(await textsOutsideThePage(page)).toEqual([]);
  });
});
