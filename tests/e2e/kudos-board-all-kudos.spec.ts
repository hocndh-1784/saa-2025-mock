import { expect, test } from "@playwright/test";

import { userA } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededHashtags } from "../fixtures/synthetic-kudos-states";
import {
  anyStarsIn,
  boardTexts,
  copyLinkOf,
  feedCards,
  hashtagOn,
  heartOf,
  personOn,
  thumbnailsOf,
  timeOf,
  viewDetailOf,
} from "./support/kudos-board-locators";
import {
  departmentOfProfile,
  fullNameOf,
  publishedReceivedInDepartment,
  seededBodyMarker,
  seededBodyMarkerIn,
  sortableKudoTime,
} from "./support/kudos-board-seed-facts";
import {
  boardViewport,
  expectFeedToHoldAt,
  filterSearch,
  isTextClipped,
  openBoardAs,
  revealFeedCard,
  scrollToEndOfFeed,
} from "./support/kudos-board-steps";
import { waitForHydration } from "./support/shell-locators";

// Screen MaZUn5xHXZ, rows C, C.2 to C.4 and C.3.1 to C.3.7. A-07 is a provisional
// default: newest first, ten at a time. Other specs add kudos while this one
// runs, so the unfiltered list is checked by its shape and exact cards are
// looked up under a hashtag and a department.

test.use({ viewport: boardViewport });

const pageSize = 10;
const withImages = seededKudos.longBodyOne;
const anonymous = seededKudos.anonPlain;
const hashtagName = (id: number) => seededHashtags.find((hashtag) => hashtag.id === id)?.name ?? "";
const filtersOf = (kudo: { hashtagIds: readonly number[]; receiver: string }) =>
  filterSearch({ hashtagId: kudo.hashtagIds[0], departmentCode: departmentOfProfile(kudo.receiver) });

test.describe("Sun* Kudos board: All Kudos", { tag: "@phase-11" }, () => {
  test("All Kudos shows ten cards, ten more after a scroll, newest first (KB-13, A-07)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(feedCards(page)).toHaveCount(pageSize);

    await scrollToEndOfFeed(page);

    await expect(feedCards(page)).toHaveCount(2 * pageSize);
    const times = (await timeOf(feedCards(page)).allInnerTexts()).map(sortableKudoTime);
    expect(times).toHaveLength(2 * pageSize);
    expect(times, "every time reads HH:mm - MM/DD/YYYY").not.toContain(null);
    expect(times).toEqual([...times].sort().reverse());
  });

  test("the list of a department with eleven kudos ends after the eleventh card (KB-13, A-07)", async ({ page }) => {
    const departmentCode = "DEPT-05";
    const total = publishedReceivedInDepartment(departmentCode);
    expect(total, "the seed gives this department one card more than a page").toBe(pageSize + 1);
    await openBoardAs(page, userA.email, filterSearch({ departmentCode }));
    await expect(feedCards(page)).toHaveCount(pageSize);

    await scrollToEndOfFeed(page);
    await expect(feedCards(page)).toHaveCount(total);
    await expectFeedToHoldAt(page, total);

    const markers = (await feedCards(page).allInnerTexts()).map(seededBodyMarkerIn);
    expect(markers, "every card is a seeded kudos").not.toContain(null);
    expect(new Set(markers).size, "no card is repeated").toBe(total);
  });

  test("an All Kudos card shows both people, time, a cut long body, hashtags, five thumbnails, heart and Copy Link (KB-13, KB-5)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email, filtersOf(withImages));
    const card = await revealFeedCard(page, seededBodyMarker(withImages.id));
    const [senderName, receiverName] = [await fullNameOf(withImages.sender), await fullNameOf(withImages.receiver)];

    await expect(personOn(card, senderName)).toBeVisible();
    await expect(personOn(card, receiverName)).toBeVisible();
    const text = await card.innerText();
    expect(text.indexOf(senderName), "the sender comes before the receiver").toBeLessThan(text.indexOf(receiverName));
    await expect(card).toContainText(departmentOfProfile(withImages.sender));
    await expect(card).toContainText(departmentOfProfile(withImages.receiver));
    await expect(timeOf(card)).toHaveText("10:00 - 12/13/2025");
    await expect
      .poll(() => isTextClipped(card, seededBodyMarker(withImages.id)), { message: "a body of seven lines is cut" })
      .toBe(true);
    for (const id of withImages.hashtagIds) {
      await expect(hashtagOn(card, hashtagName(id))).toBeVisible();
    }
    await expect(heartOf(card)).toHaveText(String(withImages.hearts));
    await expect(heartOf(card)).toBeEnabled();
    await expect(copyLinkOf(card)).toBeVisible();
    await expect(viewDetailOf(card)).toHaveCount(0);

    await expect(thumbnailsOf(card)).toHaveCount(withImages.images);
    const firstPicture = thumbnailsOf(card).first().locator("img");
    await expect
      .poll(() => firstPicture.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0))
      .toBe(true);
  });

  test("a thumbnail opens the picture in a dialog and Esc closes it (KB-15)", async ({ page }) => {
    await openBoardAs(page, userA.email, filtersOf(withImages));
    const card = await revealFeedCard(page, seededBodyMarker(withImages.id));
    const thumbnail = thumbnailsOf(card).first();
    await waitForHydration(thumbnail);

    await thumbnail.click();

    const viewer = page.getByRole("dialog");
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole("img")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
  });

  // OQ-06 is a provisional default. The card is the only place checked here: account 21 also
  // sends named kudos, so the whole-page check is done on a row of its own in kudos-board-stored-rows.spec.ts.
  test("an anonymous kudos shows Ẩn danh, no sender details and no profile link (KB-22, OQ-06)", async ({ page }) => {
    await openBoardAs(page, userA.email, filtersOf(anonymous));
    const card = await revealFeedCard(page, seededBodyMarker(anonymous.id));

    await expect(card.getByText(boardTexts.anonymous, { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: boardTexts.anonymous })).toHaveCount(0);
    await expect(card.getByRole("link")).toHaveCount(0);
    await expect(card).not.toContainText(await fullNameOf(anonymous.sender));
    await expect(card).not.toContainText(departmentOfProfile(anonymous.sender));
    await expect(card).toContainText(departmentOfProfile(anonymous.receiver));
    // Only the receiver, who has received ten kudos, carries stars.
    await expect(anyStarsIn(card)).toHaveCount(1);
    await expect(thumbnailsOf(card)).toHaveCount(0);
  });
});
