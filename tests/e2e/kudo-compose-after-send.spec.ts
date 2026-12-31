import { expect, test, type Locator, type Page } from "@playwright/test";

import { seededHashtags } from "../fixtures/synthetic-kudos-states";
import {
  composeAccounts,
  removeKudos,
  seededSunner,
  storedKudos,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  chooseRecipient,
  fillRequiredFields,
  newMarker,
  pickHashtags,
  sendAndExpectClosed,
  typeBody,
} from "./support/kudo-compose-form-steps";
import {
  allKudosCards,
  anonymousCheckbox,
  boardHeading,
  boardPillName,
  composeDialog,
  frameText,
  nicknameField,
  sentCounterRow,
  syntheticMarkerPrefix,
  titleField,
} from "./support/kudo-compose-locators";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { main, navItem, waitForHydration } from "./support/shell-locators";

// Screen ihQ26W78P2 (Viết Kudo) opened from the board of Phase 11 at /kudos.
// The sender of this spec sends from nowhere else, so its counter moves only
// here. Other tests may add and remove kudos at the same moment; every such
// row carries "Synthetic e2e" in its text.

test.describe.configure({ mode: "default" });

const chosenHashtags = ["Toàn diện", "Aim High"];
const nickname = "Synthetic e2e nick";

let sender: SeededSunner;
let recipient: SeededSunner;
let marker = "";

async function openComposeFromBoardPill(page: Page): Promise<Locator> {
  await openHomepageSignedInAs(page, sender.email);
  await page.goto("/kudos");
  await expect(main(page).getByRole("heading", { level: 1, name: boardHeading })).toBeVisible();
  const pill = navItem(main(page), boardPillName);
  await waitForHydration(pill);
  await pill.click();
  const dialog = composeDialog(page);
  await expect(dialog, "the board pill opens the compose modal (KC-1)").toBeVisible();
  return dialog;
}

const sentCount = async (page: Page) => Number((await sentCounterRow(page).innerText()).replace(/\D/g, ""));

/** The new card comes before every card that is not a row of a running test. */
async function isAheadOfEarlierCards(page: Page): Promise<boolean> {
  const texts = await allKudosCards(page).allInnerTexts();
  const mine = texts.findIndex((text) => text.includes(marker));
  const ahead = texts.slice(0, Math.max(mine, 0));
  return mine >= 0 && texts.length > mine + 1 && ahead.every((text) => text.includes(syntheticMarkerPrefix));
}

test.describe("Viết Kudo from the board, after a successful send", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.boardSender);
    recipient = await seededSunner(composeAccounts.boardRecipient);
  });

  test.beforeEach(() => {
    marker = newMarker("board");
  });

  test.afterEach(async () => {
    await removeKudos(marker);
  });

  test("the board pill opens the modal and the address stays (KC-1)", async ({ page }) => {
    const dialog = await openComposeFromBoardPill(page);

    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/kudos$/);
  });

  test("the modal closes, the kudos is in kudo_cards, first in All Kudos without a reload, and Số Kudos bạn đã gửi grows by one (KC-10, A-20)", async ({
    page,
  }) => {
    const title = `${syntheticMarkerPrefix} title`;
    const dialog = await openComposeFromBoardPill(page);
    await expect(sentCounterRow(page)).toBeVisible();
    const sentBefore = await sentCount(page);
    await expect(allKudosCards(page).first()).toBeVisible();
    await page.evaluate(() => {
      Object.assign(window, { kudoComposePageKept: true });
    });
    await chooseRecipient(page, dialog, recipient);
    await expect(titleField(dialog)).toBeVisible();
    await titleField(dialog).fill(title);
    await typeBody(page, dialog, marker);
    await pickHashtags(page, dialog, chosenHashtags);

    await sendAndExpectClosed(dialog);

    const stored = await storedKudos(marker);
    expect(stored, "one kudos is in the view").toHaveLength(1);
    expect(stored[0]).toMatchObject({
      sender_id: sender.id,
      receiver_id: recipient.id,
      title,
      is_anonymous: false,
      image_paths: [],
    });
    const chosenIds = seededHashtags.filter((hashtag) => chosenHashtags.includes(hashtag.name)).map(({ id }) => id);
    expect(stored[0].hashtag_ids).toEqual(chosenIds);

    await expect.poll(() => isAheadOfEarlierCards(page), "the new card is first in All Kudos").toBe(true);
    await expect(allKudosCards(page).filter({ hasText: marker })).toContainText(recipient.fullName);
    await expect.poll(() => sentCount(page), "the counter grows by one").toBe(sentBefore + 1);
    expect(await page.evaluate(() => "kudoComposePageKept" in window), "the page was not reloaded").toBe(true);
    await expect(page).toHaveURL(/\/kudos$/);
  });

  for (const anonymous of [
    { name: "its nickname", nickname, shown: nickname },
    { name: "Ẩn danh when no nickname is given", nickname: null, shown: frameText.anonymousSenderName },
  ]) {
    test(`an anonymous kudos without an image shows ${anonymous.name} on its card and no sender name (KC-8, OQ-06 default, KB-22)`, async ({
      page,
    }) => {
      const dialog = await openComposeFromBoardPill(page);
      await expect(anonymousCheckbox(dialog)).not.toBeChecked();
      await expect(nicknameField(dialog), "no nickname field while the option is off").toBeHidden();
      await anonymousCheckbox(dialog).check();
      await expect(nicknameField(dialog)).toBeVisible();
      if (anonymous.nickname !== null) {
        await nicknameField(dialog).fill(anonymous.nickname);
      }
      await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags: chosenHashtags });

      await sendAndExpectClosed(dialog);

      const stored = await storedKudos(marker);
      expect(stored, "one kudos is in the view").toHaveLength(1);
      expect(stored[0]).toMatchObject({ is_anonymous: true, anonymous_nickname: anonymous.nickname, image_paths: [] });
      const card = allKudosCards(page).filter({ hasText: marker });
      await expect(card).toHaveCount(1);
      await expect(card.getByText(anonymous.shown, { exact: true })).toBeVisible();
      expect(await card.innerText(), "the card does not name its sender").not.toContain(sender.fullName);
    });
  }
});
