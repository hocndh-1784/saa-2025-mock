import { expect, type Locator, type Page, type Request } from "@playwright/test";

import {
  activeHighlightCard,
  bannerTitle,
  boardPath,
  feedCards,
  filterChoice,
  heartOf,
  nextCard,
  pageLabel,
} from "./kudos-board-locators";
import { jumpToBottom } from "./page-scroll";
import { openHomepageSignedInAs } from "./reuse-signed-in-session";
import { expectMenuClosed, openMenu, waitForHydration } from "./shell-locators";

// The frame of screen MaZUn5xHXZ is 1440 wide.
export const boardViewport = { width: 1440, height: 1024 };

/** The query string the board reads its filters from (src/features/kudos/kudo-filters.ts). */
export function filterSearch(filters: { hashtagId?: number; departmentCode?: string }): string {
  const params = new URLSearchParams();
  if (filters.hashtagId !== undefined) {
    params.set("hashtag", String(filters.hashtagId));
  }
  if (filters.departmentCode !== undefined) {
    params.set("department", filters.departmentCode);
  }
  return `?${params.toString()}`;
}

/** Leaves the page on the board, signed in. Fails on the banner title while the screen does not exist. */
export async function openBoardAs(page: Page, email: string, search = ""): Promise<void> {
  await openHomepageSignedInAs(page, email);
  await page.goto(`${boardPath}${search}`);
  await expect(bannerTitle(page)).toBeVisible();
}

export async function scrollToEndOfFeed(page: Page): Promise<void> {
  await feedCards(page).last().scrollIntoViewIfNeeded();
  await jumpToBottom(page);
}

/** The All Kudos card that holds the text, scrolling for more cards until it is loaded. */
export async function revealFeedCard(page: Page, text: string): Promise<Locator> {
  const card = feedCards(page).filter({ hasText: text });
  await expect(feedCards(page).first()).toBeVisible();
  await expect(async () => {
    if ((await card.count()) === 0) {
      await scrollToEndOfFeed(page);
    }
    await expect(card).toHaveCount(1, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  return card;
}

/**
 * Scrolls to the end several times and reads the number of cards each time. A
 * load that should not happen gets the time to land before the count is judged.
 */
export async function expectFeedToHoldAt(page: Page, total: number, reads = 6): Promise<void> {
  const counts: number[] = [];
  await expect
    .poll(
      async () => {
        await scrollToEndOfFeed(page);
        counts.push(await feedCards(page).count());
        return counts.length;
      },
      { intervals: [250], timeout: 15_000 },
    )
    .toBeGreaterThanOrEqual(reads);
  expect(counts, "the list stays at its last card after every scroll").toEqual(counts.map(() => total));
}

/** Moves Highlight forward until the centre card holds the text. Highlight has five cards at most. */
export async function walkHighlightTo(page: Page, text: string): Promise<Locator> {
  const active = activeHighlightCard(page);
  await expect(active).toHaveCount(1);
  const next = nextCard(page).first();
  await waitForHydration(next);
  for (let position = 1; position < 5; position += 1) {
    if ((await active.innerText()).includes(text) || (await next.isDisabled())) {
      break;
    }
    await next.click();
    await expect(pageLabel(page)).toHaveText(new RegExp(`^${position + 1}/`));
  }
  await expect(active).toContainText(text);
  return active;
}

/**
 * True when an element of the card that holds the text shows less than its
 * content. The check reads sizes only, so it holds for any way of cutting the text in CSS.
 */
export const isTextClipped = (card: Locator, text: string): Promise<boolean> =>
  card.evaluate(
    (element, wanted) =>
      [...element.querySelectorAll("*")].some(
        (node) =>
          (node.textContent ?? "").includes(wanted) &&
          node.clientHeight > 0 &&
          node.scrollHeight > node.clientHeight + 1,
      ),
    text,
  );

/** Opens a filter dropdown, clicks the value, and waits for the dropdown to close. */
export async function chooseFilterValue(trigger: Locator, value: string): Promise<void> {
  const panel = await openMenu(trigger);
  await filterChoice(panel, value).click();
  await expectMenuClosed(trigger, panel);
}

export async function expectAllDisabled(buttons: Locator): Promise<void> {
  await expect(buttons.first()).toBeDisabled();
  for (const button of await buttons.all()) {
    await expect(button).toBeDisabled();
  }
}

export async function heartCountOf(card: Locator): Promise<number> {
  await expect(heartOf(card)).toHaveText(/^\s*\d+\s*$/);
  return Number((await heartOf(card).innerText()).trim());
}

// A server action is a POST with a Next-Action header, whatever address it is sent to.
const isServerAction = (request: Request) => request.method() === "POST" && "next-action" in request.headers();

/** Holds every server action of the page until `release` is called. A local mock: nothing leaves this machine. */
export async function holdServerActions(page: Page): Promise<{ held: () => number; release: () => void }> {
  let held = 0;
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*", async (route) => {
    if (isServerAction(route.request())) {
      held += 1;
      await released;
    }
    await route.fallback();
  });
  return { held: () => held, release };
}

/** Makes every server action of the page fail as a dropped connection would. */
export async function failServerActions(page: Page): Promise<{ failed: () => number }> {
  let failed = 0;
  await page.route("**/*", async (route) => {
    if (isServerAction(route.request())) {
      failed += 1;
      await route.abort("failed");
      return;
    }
    await route.fallback();
  });
  return { failed: () => failed };
}
