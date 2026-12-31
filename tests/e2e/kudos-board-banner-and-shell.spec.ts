import { expect, test } from "@playwright/test";

import { userA } from "../fixtures/synthetic-accounts";
import { seededFilterPairs, seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { expectOutlineRing } from "./support/keyboard-walk";
import {
  activeHighlightCard,
  allKudosSection,
  bannerTitle,
  boardPath,
  boardTexts,
  composePill,
  departmentFilter,
  feedCards,
  hashtagFilter,
  highlightSection,
  kudosLogo,
  personOn,
  sidebar,
  spotlightSection,
  viewDetailOf,
} from "./support/kudos-board-locators";
import { fullNameOf, seededBodyMarker } from "./support/kudos-board-seed-facts";
import { boardViewport, filterSearch, openBoardAs } from "./support/kudos-board-steps";
import { bottomOf, boxOf, rightOf } from "./support/layout-box";
import { expectComingSoonAndStay } from "./support/milestone-journey-steps";
import { hasSidewaysScroll } from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { choicesIn, header, headerLinkNames, main, navItem, panelOf, waitForHydration } from "./support/shell-locators";

// Screen MaZUn5xHXZ, rows A and A.1, and what the shared shell does on the board.
// The first Highlight card for account 1 is its own kudos to account 6
// (tests/fixtures/synthetic-kudos-named-cases.ts, topFirst).

test.use({ viewport: boardViewport });

const ownKudo = seededKudos.topFirst;

test.describe("Sun* Kudos board: banner and shell", { tag: "@phase-11" }, () => {
  test("the banner shows the title, the Kudos logo and the pill (KB-1)", async ({ page }) => {
    await openBoardAs(page, userA.email);

    await expect(page).toHaveURL((url) => url.pathname === boardPath);
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(kudosLogo(page)).toBeVisible();
    await expect(composePill(page)).toBeEnabled();
    const title = await boxOf(bannerTitle(page));
    const logo = await boxOf(kudosLogo(page));
    expect(logo.y, "the logo sits below the title (row A)").toBeGreaterThan(title.y);
    const highlight = await boxOf(highlightSection(page));
    expect(bottomOf(logo), "the logo sits above the Highlight section").toBeLessThanOrEqual(highlight.y + 1);
  });

  test("the header entry Sun* Kudos is the current page on the board (CM-9)", async ({ page }) => {
    await openBoardAs(page, userA.email);

    for (const name of headerLinkNames) {
      const entry = navItem(header(page), name);
      if (name === "Sun* Kudos") {
        await expect(entry).toHaveAttribute("aria-current", "page");
      } else {
        await expect(entry).not.toHaveAttribute("aria-current", "page");
      }
    }
  });

  test("Xem chi tiết, the card content and another Sunner's name show coming soon (KB-20, D-18)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const card = activeHighlightCard(page);
    await expect(card).toContainText(seededBodyMarker(ownKudo.id));
    const detail = viewDetailOf(card);
    await waitForHydration(detail);

    await expectComingSoonAndStay(page, () => detail.click());
    await expectComingSoonAndStay(page, () => card.getByText(seededBodyMarker(ownKudo.id)).click());
    const receiver = personOn(card, await fullNameOf(ownKudo.receiver));
    await expectComingSoonAndStay(page, () => receiver.click());
  });

  // /profile arrives with Phase 13, so the link is read and not followed.
  test("the viewer's own name on a card is a link to /profile (KB-20, D-18)", async ({ page }) => {
    await openBoardAs(page, userA.email);
    const card = activeHighlightCard(page);
    await expect(card).toContainText(seededBodyMarker(ownKudo.id));

    const ownName = card.getByRole("link", { name: await fullNameOf(userA.id), exact: true }).first();
    await expect(ownName).toHaveAttribute("href", "/profile");
  });

  // The English wording is a working translation nobody has reviewed, so the test pins no English sentence.
  test("in English the Vietnamese sentences are gone and the terms of the frame stay (XC-3)", async ({
    page,
    context,
    baseURL,
  }) => {
    if (!baseURL) {
      throw new Error("The Playwright config sets no baseURL.");
    }
    await openHomepageSignedInAs(page, userA.email);
    await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL }]);
    await page.goto(`${boardPath}${filterSearch(seededFilterPairs.noMatches)}`);

    const title = main(page).getByRole("heading", { level: 1 });
    await expect(title).toHaveText(/\S/);
    await expect(title).not.toHaveText(boardTexts.bannerTitle);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    for (const section of [highlightSection(page), spotlightSection(page), allKudosSection(page)]) {
      await expect(section).toBeVisible();
    }
    for (const vietnamese of [boardTexts.composePill, boardTexts.noKudos, boardTexts.openGift]) {
      await expect(main(page).getByText(vietnamese, { exact: true })).toHaveCount(0);
    }
  });

  test("the hashtag filter opens with Enter and closes with Esc, focus back on its button (CM-8, CM-13)", async ({
    page,
  }) => {
    await openBoardAs(page, userA.email);
    const trigger = hashtagFilter(page);
    await waitForHydration(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = await panelOf(trigger);
    await expect(panel).toBeVisible();
    await page.keyboard.press("Tab");
    await expectOutlineRing(choicesIn(panel).first());

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  // The Highlight row keeps its side cards past the edge on purpose, so the
  // check is on the page scroll and on the controls a visitor needs.
  test("the board fits a 375px window without a sideways scroll (phase check at 375px)", async ({ page }) => {
    const width = 375;
    await page.setViewportSize({ width, height: 812 });
    await openBoardAs(page, userA.email);

    expect(await hasSidewaysScroll(page), "the page scrolls sideways").toBe(false);
    const mustFit = [
      bannerTitle(page),
      composePill(page),
      hashtagFilter(page),
      departmentFilter(page),
      activeHighlightCard(page),
      feedCards(page).first(),
      sidebar(page),
    ];
    for (const target of mustFit) {
      const box = await boxOf(target);
      expect(box.x, "starts inside the page").toBeGreaterThanOrEqual(0);
      expect(rightOf(box), "ends inside the page").toBeLessThanOrEqual(width);
    }
  });
});
