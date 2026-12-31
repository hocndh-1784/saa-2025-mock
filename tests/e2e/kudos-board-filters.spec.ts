import { expect, test, type Locator } from "@playwright/test";

import { departmentCodes, userA } from "../fixtures/synthetic-accounts";
import { seededFilterPairs, seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededHashtags } from "../fixtures/synthetic-kudos-states";
import {
  activeHighlightCard,
  allKudosSection,
  boardTexts,
  cardsIn,
  departmentFilter,
  feedCards,
  filterChoice,
  hashtagFilter,
  hashtagOn,
  highlightSection,
  nextCard,
  pageLabel,
} from "./support/kudos-board-locators";
import { seededBodyMarker } from "./support/kudos-board-seed-facts";
import { boardViewport, chooseFilterValue, filterSearch, openBoardAs } from "./support/kudos-board-steps";
import { choicesIn, expectMenuClosed, openMenu, waitForHydration } from "./support/shell-locators";

// Screens JWpsISMAaM, WXK5AYB_rG and 7zur22HAsh on the board MaZUn5xHXZ, rows B.1,
// B.1.1 and B.1.2. A-05 is a provisional default: one value per filter, AND,
// the chosen value clicked again clears it. The department list is the fifty
// synthetic codes of the local database, which stand in for the names in the spec.

test.use({ viewport: boardViewport });

const pair = seededFilterPairs.twoMatches;
const hashtagOfPair = seededHashtags.find((hashtag) => hashtag.id === pair.hashtagId)?.name ?? "";
const hasQuery = (name: string, value?: string) => (url: URL) =>
  value === undefined ? !url.searchParams.has(name) : url.searchParams.get(name) === value;

const choiceNames = async (panel: Locator) =>
  (await choicesIn(panel).allInnerTexts()).map((text) => text.trim().replace(/^#\s*/, ""));

test.describe("Sun* Kudos board: filters", { tag: "@phase-11" }, () => {
  test("the hashtag dropdown lists the thirteen hashtags in the order of the spec (KB-11, OQ-02)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(hashtagFilter(page)).toHaveText(boardTexts.hashtagFilter);

    const panel = await openMenu(hashtagFilter(page));

    expect(await choiceNames(panel)).toEqual(seededHashtags.map((hashtag) => hashtag.name));
  });

  test("the department dropdown lists the fifty departments and scrolls (KB-11)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    await expect(departmentFilter(page)).toHaveText(boardTexts.departmentFilter);

    const panel = await openMenu(departmentFilter(page));

    expect(await choiceNames(panel)).toEqual(departmentCodes);
    const scrolls = await panel.evaluate((element) =>
      [element, ...element.querySelectorAll("*")].some(
        (node) =>
          ["auto", "scroll"].includes(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 1,
      ),
    );
    expect(scrolls, "the list is taller than its frame and scrolls").toBe(true);
  });

  test("one hashtag and one department combine with AND on Highlight and on All Kudos (KB-10, A-05)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);

    await chooseFilterValue(hashtagFilter(page), hashtagOfPair);
    await expect(hashtagFilter(page)).toContainText(hashtagOfPair);
    await expect(page).toHaveURL(hasQuery("hashtag", String(pair.hashtagId)));
    await chooseFilterValue(departmentFilter(page), pair.departmentCode);
    await expect(departmentFilter(page)).toContainText(pair.departmentCode);
    await expect(page).toHaveURL(hasQuery("department", pair.departmentCode));

    // Both matches have no heart, so both lists put the newer one first.
    const newestFirst = [seededKudos.pairTwo.id, seededKudos.pairOne.id];
    expect([...pair.kudoIds].sort()).toEqual([...newestFirst].sort());
    await expect(feedCards(page)).toHaveCount(newestFirst.length);
    for (const [index, kudoId] of newestFirst.entries()) {
      await expect(feedCards(page).nth(index)).toContainText(seededBodyMarker(kudoId));
    }
    await expect(pageLabel(page)).toHaveText(`1/${newestFirst.length}`);
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(newestFirst[0]));
  });

  test("the chosen value is marked, and choosing it again clears that filter only (KB-10, A-05)", async ({ page }) => {
    await openBoardAs(page, userA.email, filterSearch(pair));
    await expect(hashtagFilter(page)).toContainText(hashtagOfPair);
    await expect(departmentFilter(page)).toContainText(pair.departmentCode);

    const panel = await openMenu(hashtagFilter(page));
    await expect(filterChoice(panel, hashtagOfPair)).toHaveAttribute("aria-pressed", "true");
    await filterChoice(panel, hashtagOfPair).click();
    await expectMenuClosed(hashtagFilter(page), panel);
    await expect(hashtagFilter(page)).toHaveText(boardTexts.hashtagFilter);
    await expect(page).toHaveURL(hasQuery("hashtag"));
    await expect(page).toHaveURL(hasQuery("department", pair.departmentCode));

    await chooseFilterValue(departmentFilter(page), pair.departmentCode);
    await expect(departmentFilter(page)).toHaveText(boardTexts.departmentFilter);
    await expect(page).toHaveURL(hasQuery("department"));
  });

  test("a pair with no match shows the empty text in Highlight and in All Kudos (KB-14)", async ({ page }) => {
    await openBoardAs(page, userA.email, filterSearch(seededFilterPairs.noMatches));

    for (const section of [highlightSection(page), allKudosSection(page)]) {
      await expect(section.getByText(boardTexts.noKudos, { exact: true })).toBeVisible();
      await expect(cardsIn(section)).toHaveCount(0);
    }
    await expect(pageLabel(page)).toHaveCount(0);
  });

  test("a hashtag on a card becomes the hashtag filter of both lists (KB-12)", async ({ page }) => {
    const [first, withSameHashtag, withoutIt] = [seededKudos.topFirst, seededKudos.tieNewer, seededKudos.topSecond];
    const clicked = seededHashtags.find((hashtag) => hashtag.id === first.hashtagIds[1]);
    expect(withSameHashtag.hashtagIds).toContain(clicked?.id);
    expect(withoutIt.hashtagIds).not.toContain(clicked?.id);
    await openBoardAs(page, userA.email);
    const tag = hashtagOn(activeHighlightCard(page), clicked?.name ?? "");
    await waitForHydration(tag);

    await tag.click();

    await expect(page).toHaveURL(hasQuery("hashtag", String(clicked?.id)));
    await expect(hashtagFilter(page)).toContainText(clicked?.name ?? "");
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(first.id));
    await nextCard(page).first().click();
    await expect(activeHighlightCard(page)).toContainText(seededBodyMarker(withSameHashtag.id));
  });

  test("choosing a filter puts Highlight back on its first card (KB-10)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    const next = nextCard(page).first();
    await waitForHydration(next);
    await next.click();
    await expect(pageLabel(page)).toHaveText("2/5");

    await chooseFilterValue(hashtagFilter(page), hashtagOfPair);

    await expect(pageLabel(page)).toHaveText(/^1\/\d+$/);
  });
});
