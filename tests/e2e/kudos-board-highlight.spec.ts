import { expect, test } from "@playwright/test";

import { userA } from "../fixtures/synthetic-accounts";
import { seededFilterPairs, seededHighlightOrder, seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededHashtags } from "../fixtures/synthetic-kudos-states";
import {
  activeHighlightCard,
  bannerTitle,
  boardPath,
  boardTexts,
  copyLinkOf,
  hashtagFilter,
  hashtagOn,
  heartOf,
  nextCard,
  pageLabel,
  personOn,
  previousCard,
  starSentences,
  starsOf,
  timeOf,
  viewDetailOf,
} from "./support/kudos-board-locators";
import { departmentOfProfile, fullNameOf, seededBodyMarker } from "./support/kudos-board-seed-facts";
import {
  boardViewport,
  expectAllDisabled,
  filterSearch,
  isTextClipped,
  openBoardAs,
  walkHighlightTo,
} from "./support/kudos-board-steps";
import { boxOf } from "./support/layout-box";
import { main, toast, waitForHydration } from "./support/shell-locators";

// Screen MaZUn5xHXZ, rows B, B.2 to B.5. The five kudos with the most hearts
// and their order are the named cases of tests/fixtures/synthetic-kudos-named-cases.ts.
// Other specs write kudos with no heart while this one runs, which cannot reach the top five.

test.use({ viewport: boardViewport });

const first = seededKudos.topFirst;
const hashtagName = (id: number) => seededHashtags.find((hashtag) => hashtag.id === id)?.name ?? "";

test.describe("Sun* Kudos board: Highlight", { tag: "@phase-11" }, () => {
  test("Highlight walks the five kudos with the most hearts, the newer first on a tie (KB-2, A-06)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const next = nextCard(page).first();
    await waitForHydration(next);

    for (const [index, kudoId] of seededHighlightOrder.entries()) {
      await expect(pageLabel(page)).toHaveText(`${index + 1}/${seededHighlightOrder.length}`);
      await expect(activeHighlightCard(page)).toHaveCount(1);
      await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(kudoId));
      if (index < seededHighlightOrder.length - 1) {
        await next.click();
      }
    }
  });

  // Rows B.2.1 and B.2.2 carry each other's names in the spec, so position decides which arrow is which.
  test("the arrows stop at both ends and the previous arrow is the left one (KB-3)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    const previous = previousCard(page);
    const next = nextCard(page);

    await expect(pageLabel(page)).toHaveText("1/5");
    await expectAllDisabled(previous);
    await expect(next.first()).toBeEnabled();
    expect((await boxOf(previous.first())).x).toBeLessThan((await boxOf(next.first())).x);

    await waitForHydration(next.first());
    for (const label of ["2/5", "3/5", "4/5", "5/5"]) {
      await next.first().click();
      await expect(pageLabel(page)).toHaveText(label);
    }
    await expectAllDisabled(next);
    await previous.first().click();
    await expect(pageLabel(page)).toHaveText("4/5");
  });

  test("a Highlight card shows both people, stars, time, hashtags, hearts, its two actions and a cut long body (KB-4, KB-5, KB-6)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const card = activeHighlightCard(page);
    await expect(card).toContainText(seededBodyMarker(first.id));
    const [senderName, receiverName] = [await fullNameOf(first.sender), await fullNameOf(first.receiver)];

    await expect(personOn(card, senderName)).toBeVisible();
    await expect(personOn(card, receiverName)).toBeVisible();
    const text = await card.innerText();
    expect(text.indexOf(senderName), "the sender comes before the receiver").toBeLessThan(text.indexOf(receiverName));
    await expect(card).toContainText(departmentOfProfile(first.sender));
    await expect(card).toContainText(departmentOfProfile(first.receiver));
    await expect(timeOf(card)).toHaveText("10:00 - 12/03/2025");
    for (const id of first.hashtagIds) {
      await expect(hashtagOn(card, hashtagName(id))).toBeVisible();
    }
    await expect(heartOf(card)).toHaveText(String(first.hearts));
    await expect(copyLinkOf(card)).toBeVisible();
    await expect(viewDetailOf(card)).toBeVisible();

    // Account 1 has received 50 kudos and account 6 has received 10.
    await expect(starsOf(card, 3)).toHaveCount(1);
    await expect(starsOf(card, 2)).toHaveCount(0);
    await expect(starsOf(card, 1)).toHaveCount(1);
    await starsOf(card, 1).hover();
    await expect(page.getByRole("tooltip").filter({ hasText: starSentences[1] })).toBeVisible();

    // Kudos 10 has seven lines and no heart, so it reaches Highlight only under its own hashtag and department.
    const long = seededKudos.longBodyOne;
    const ownFilters = { hashtagId: long.hashtagIds[0], departmentCode: departmentOfProfile(long.receiver) };
    await page.goto(`${boardPath}${filterSearch(ownFilters)}`);
    const longCard = await walkHighlightTo(page, seededBodyMarker(long.id));
    await expect.poll(() => isTextClipped(longCard, seededBodyMarker(long.id)), { message: "a long body is cut" }).toBe(true);
  });

  test("the heart is disabled on the viewer's own kudos and shows a heart the viewer gave (KB-7)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    const ownHeart = heartOf(activeHighlightCard(page));
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(first.id));
    await expect(ownHeart).toBeDisabled();
    await expect(ownHeart).toHaveAttribute("aria-pressed", "false");

    const hearted = seededKudos.tieNewer;
    const next = nextCard(page).first();
    await waitForHydration(next);
    for (let step = 1; step < seededHighlightOrder.length; step += 1) {
      await next.click();
    }
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(hearted.id));
    await expect(heartOf(activeHighlightCard(page))).toBeEnabled();
    await expect(heartOf(activeHighlightCard(page))).toHaveAttribute("aria-pressed", "true");
    await expect(heartOf(activeHighlightCard(page))).toHaveText(String(hearted.hearts));
  });

  test("Copy Link puts the kudos address on the clipboard and shows the toast (KB-9, D-18)", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openBoardAs(page, userA.email);
    const card = activeHighlightCard(page);
    await expect(card).toContainText(seededBodyMarker(first.id));
    const copy = copyLinkOf(card);
    await waitForHydration(copy);

    await copy.click();

    await expect(toast(page, boardTexts.linkCopied)).toBeVisible();
    const address = `${new URL(page.url()).origin}${boardPath}?kudo=${first.id}`;
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(address);
  });

  // The hidden kudos holds 11 hearts, two more than the first card, and would lead if it leaked.
  test("a hidden kudos with the most hearts is on neither list (KB-23)", async ({ page }) => {
    const hidden = seededKudos.hiddenMostHearts;
    expect(hidden.hearts).toBeGreaterThan(first.hearts);
    await openBoardAs(page, userA.email);
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(first.id));
    await expect(main(page).getByText(seededBodyMarker(hidden.id))).toHaveCount(0);

    const ownFilters = { hashtagId: hidden.hashtagIds[0], departmentCode: departmentOfProfile(hidden.receiver) };
    await page.goto(`${boardPath}${filterSearch(ownFilters)}`);
    await expect(bannerTitle(page)).toBeVisible();
    await expect(hashtagFilter(page)).toContainText(hashtagName(ownFilters.hashtagId));
    await expect(main(page).getByText(seededBodyMarker(hidden.id))).toHaveCount(0);
  });

  test("with two matches Highlight shows 1/2 and ends on 2/2 (A-06)", async ({ page }) => {
    const pair = seededFilterPairs.twoMatches;
    await openBoardAs(page, userA.email, filterSearch(pair));

    await expect(pageLabel(page)).toHaveText("1/2");
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(seededKudos.pairTwo.id));
    const next = nextCard(page).first();
    await waitForHydration(next);
    await next.click();
    await expect(pageLabel(page)).toHaveText("2/2");
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(seededKudos.pairOne.id));
    await expectAllDisabled(nextCard(page));
  });
});
