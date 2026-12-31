import { expect, test } from "@playwright/test";

import { removeImageFilesOf, removeKudos, seededSunner } from "./support/kudo-compose-database";
import { isDecoded, newMarker } from "./support/kudo-compose-form-steps";
import * as board from "./support/kudos-board-locators";
import * as ownRows from "./support/kudos-board-own-rows";
import { boardViewport, chooseFilterValue, openBoardAs, revealFeedCard } from "./support/kudos-board-steps";
import * as journey from "./support/milestone-2-journey-data";
import { expectRulesLeadToCompose, journeyLink, sendKudoWithLinkAndImage } from "./support/milestone-2-journey-steps";
import { clickHydrated, expectRedirectToLogin } from "./support/milestone-journey-steps";
import { badgeSlot, openGiftOnProfile, profileCards, profileName, profileStatRow } from "./support/profile-page-locators";
import * as box from "./support/secret-box-locators";
import { accountButton, choicesIn, expectArrivalOnKudosBoard, header, navItem, openMenu } from "./support/shell-locators";
import { loginButton, signInAs } from "./support/sign-in-as";

// Milestone 2 gate, F17.1 of the Phase 17 plan. Each step has its own spec in
// Phases 11 to 15; this file looks for faults between screens: a page the
// router kept, a filter lost by a heart, a number another account changed, a
// modal opened on a page that did not load its data. The numbers of the
// visitor are read first and compared by their change.

const journeyMarker = "Synthetic e2e milestone 2 journey";
const labels = board.statLabels;
const createdRows: string[] = [];

/** One removal that fails does not keep the others from running; the hook still fails afterwards. */
async function removeEverythingWritten(): Promise<void> {
  const removals = [
    async () => {
      await ownRows.removeOwnKudos(createdRows);
      createdRows.length = 0;
    },
    () => removeKudos(journeyMarker),
    () => removeImageFilesOf(journey.visitorAccount.id),
    journey.removeVisitorBoxes,
  ];
  const failures: unknown[] = [];
  for (const remove of removals) {
    await remove().catch((error: unknown) => failures.push(error));
  }
  if (failures.length > 0) {
    throw new AggregateError(failures, `Cleanup failed: ${failures.map(String).join("; ")}`);
  }
}

test.use({ viewport: boardViewport });

test.describe("Milestone 2", { tag: "@phase-17" }, () => {
  test.beforeEach(async () => {
    await removeEverythingWritten();
    await ownRows.removeStaleOwnKudos();
    await journey.giveVisitorOneBox();
  });

  test.afterEach(removeEverythingWritten);

  test("one visitor filters, hearts, sends, opens a box and signs out, and every screen agrees (F17.1)", async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    if (!baseURL) {
      throw new Error("The Playwright config sets no baseURL.");
    }
    test.setTimeout(180_000);
    const visitor = await seededSunner(journey.journeyAccounts.visitor);
    const colleague = await seededSunner(journey.journeyAccounts.colleague);
    const hashtag = await ownRows.hashtagUnusedInDepartment(ownRows.ownRowDepartment);
    const toHeart = await ownRows.insertOwnKudo({
      markerPrefix: "Synthetic e2e board milestone 2",
      sender: journey.journeyAccounts.colleague,
      hashtagId: hashtag.id,
    });
    createdRows.push(toHeart.id);
    const marker = newMarker("milestone 2 journey");
    let sentBefore = 0;
    let heartsBefore = 0;
    let sentId = "";

    await test.step("sign in and open the board from the header (CM-1, KB-16)", async () => {
      await signInAs(page, visitor.email);
      await clickHydrated(navItem(header(page), "Sun* Kudos"));
      await expectArrivalOnKudosBoard(page);
      sentBefore = await journey.numberIn(board.statRow(page, labels.kudosSent));
      heartsBefore = await journey.numberIn(board.statRow(page, labels.heartsReceived));
      await expect(board.statRow(page, labels.boxesUnopened, 1)).toBeVisible();
    });

    await test.step("two filters leave the matching kudos, and a heart keeps them (KB-10, KB-7)", async () => {
      await chooseFilterValue(board.hashtagFilter(page), hashtag.name);
      await expect(board.hashtagFilter(page)).toContainText(hashtag.name);
      await chooseFilterValue(board.departmentFilter(page), ownRows.ownRowDepartment);
      await expect(board.departmentFilter(page)).toContainText(ownRows.ownRowDepartment);
      const card = await revealFeedCard(page, toHeart.marker);
      await expect(board.feedCards(page).filter({ hasText: "Lời cảm ơn mẫu số" })).toHaveCount(0);
      const filteredAddress = page.url();

      await clickHydrated(board.heartOf(card));

      await expect(board.heartOf(card)).toHaveAttribute("aria-pressed", "true");
      await expect(board.heartOf(card)).toHaveText("1");
      await expect.poll(() => ownRows.heartRowsOf(toHeart.id, visitor.id)).toBe(1);
      await expect(board.heartOf(card)).toBeEnabled();
      expect(page.url()).toBe(filteredAddress);
      await expect(board.hashtagFilter(page)).toContainText(hashtag.name);
      await expect(board.departmentFilter(page)).toContainText(ownRows.ownRowDepartment);
    });

    await test.step("Copy Link puts the address of that kudos on the clipboard (KB-9)", async () => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const card = board.feedCards(page).filter({ hasText: toHeart.marker });
      await board.copyLinkOf(card).click();
      await expect(card.getByText(board.boardTexts.linkCopied, { exact: true })).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(`${new URL(baseURL).origin}/kudos?kudo=${toHeart.id}`);
    });

    await test.step("without the filters, a kudos with a link and an image is sent and is first in the feed (KC-10, KC-14)", async () => {
      await chooseFilterValue(board.hashtagFilter(page), hashtag.name);
      await expect(board.hashtagFilter(page)).toHaveText(board.boardTexts.hashtagFilter);
      await chooseFilterValue(board.departmentFilter(page), ownRows.ownRowDepartment);
      await expect(board.departmentFilter(page)).toHaveText(board.boardTexts.departmentFilter);

      sentId = await sendKudoWithLinkAndImage(page, { sender: visitor, recipient: colleague, marker });

      await expect.poll(() => journey.isFirstAmongSeededCards(page, marker), "first without a reload").toBe(true);
      const card = board.feedCards(page).filter({ hasText: marker });
      const link = card.getByRole("link", { name: journeyLink.text, exact: true });
      await expect(link).toHaveAttribute("href", journeyLink.address);
      await expect.poll(() => isDecoded(board.thumbnailsOf(card).first().locator("img"))).toBe(true);
      await expect(board.statRow(page, labels.kudosSent, sentBefore + 1)).toBeVisible();
    });

    await test.step("the profile shows the kudos and the new number (PF-3, PF-6)", async () => {
      await journey.openProfileFromMenu(page);
      await expect(profileName(page, visitor.fullName)).toBeVisible();
      await expect(profileCards(page).filter({ hasText: marker })).toHaveCount(1);
      await expect(profileStatRow(page, labels.kudosSent, sentBefore + 1)).toBeVisible();
      await expect(profileStatRow(page, labels.heartsReceived, heartsBefore)).toBeVisible();
    });

    await test.step("a heart from another account reaches the visitor's profile (PF-3, KB-8, OQ-01 default)", async () => {
      const other = await browser.newContext({ baseURL, viewport: boardViewport });
      try {
        const otherPage = await other.newPage();
        await openBoardAs(otherPage, ownRows.viewer.email);
        await clickHydrated(board.heartOf(await revealFeedCard(otherPage, marker)));
        await expect.poll(() => ownRows.heartRowsOf(sentId, ownRows.viewer.id)).toBe(1);
      } finally {
        await other.close();
      }

      await page.reload();

      await expect(profileStatRow(page, labels.heartsReceived, heartsBefore + 1)).toBeVisible();
      await expect(board.heartOf(profileCards(page).filter({ hasText: marker }))).toHaveText("1");
    });

    await test.step("a box opened on the board changes the board and the badge slot of the profile (SB-2, SB-6, PF-8)", async () => {
      await navItem(header(page), "Sun* Kudos").click();
      await expectArrivalOnKudosBoard(page);
      const dialog = await box.openSecretBoxDialog(page, board.openGiftButton(page));
      await box.boxButton(dialog).click();
      await expect(box.receivedBadge(dialog)).toHaveCount(1);
      const badges = await journey.visitorBadges();
      expect(badges, "the database gave one badge").toHaveLength(1);
      await expect(dialog.getByRole("img", { name: badges[0], exact: true })).toBeVisible();
      await box.closeSecretBox(dialog).click();
      await expect(board.statRow(page, labels.boxesOpened, 1)).toBeVisible();

      await journey.openProfileFromMenu(page);

      await expect(badgeSlot(page, badges[0])).toHaveAttribute("data-collected", "true");
      await expect(profileStatRow(page, labels.boxesOpened, 1)).toBeVisible();
      await expect(profileStatRow(page, labels.boxesUnopened, 0)).toBeVisible();
      await expect(openGiftOnProfile(page)).toBeDisabled();
    });

    await test.step("on the awards page the rules lead to a compose form that has its hashtags (RL-3, KC-6)", async () => {
      await navItem(header(page), "Awards Information").click();
      await expect(page).toHaveURL(/\/awards$/);
      await expectRulesLeadToCompose(page);
    });

    await test.step("Logout ends the session for the board and the profile (CM-6, CM-7)", async () => {
      const panel = await openMenu(accountButton(page));
      await expect(choicesIn(panel)).toHaveText(["Profile", "Logout"]);
      await panel.getByRole("button", { name: "Logout", exact: true }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(loginButton(page)).toBeEnabled();
      for (const path of ["/kudos", "/profile"]) {
        expectRedirectToLogin(await page.request.get(path, { maxRedirects: 0 }), baseURL, `${path} after Logout`);
      }
    });
  });
});
