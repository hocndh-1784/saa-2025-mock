import { expect, test, type Locator, type Page } from "@playwright/test";

import { heartOf } from "./support/kudos-board-locators";
import {
  hashtagUnusedInDepartment,
  heartRowsOf,
  insertOwnKudo,
  ownRowAccounts,
  ownRowDepartment,
  removeOwnKudos,
  removeStaleOwnKudos,
  viewer,
  type OwnKudo,
} from "./support/kudos-board-own-rows";
import {
  boardViewport,
  failServerActions,
  filterSearch,
  heartCountOf,
  holdServerActions,
  openBoardAs,
  revealFeedCard,
} from "./support/kudos-board-steps";
import { waitForHydration } from "./support/shell-locators";

// Screen MaZUn5xHXZ, rows B.4.4, C.4 and C.4.1. The viewer is account 29. Each
// test hearts a kudos it writes itself (account 30 to account 28) and removes
// again, so no seeded heart count moves and no test waits for another. Who is
// credited for a heart (KB-8, OQ-01) is a database rule proven in tests/db and
// is not repeated here.

test.use({ viewport: boardViewport });

const markerPrefix = "Synthetic e2e board heart";
const created: string[] = [];
let hashtagId = 0;
let ownBoard = "";

/** Writes the kudos of one test and opens the board on its card. */
async function openOwnCard(page: Page): Promise<{ kudo: OwnKudo; card: Locator }> {
  const kudo = await insertOwnKudo({ markerPrefix, sender: ownRowAccounts.namedSender, hashtagId });
  created.push(kudo.id);
  await openBoardAs(page, viewer.email, ownBoard);
  return { kudo, card: await revealFeedCard(page, kudo.marker) };
}

test.describe("Sun* Kudos board: heart", { tag: "@phase-11" }, () => {
  test.beforeAll(async () => {
    await removeStaleOwnKudos();
    const hashtag = await hashtagUnusedInDepartment(ownRowDepartment);
    hashtagId = hashtag.id;
    ownBoard = filterSearch({ hashtagId, departmentCode: ownRowDepartment });
  });

  test.afterEach(async () => {
    await removeOwnKudos(created.splice(0));
  });

  test("a click gives a heart and adds one, the next click takes both back (KB-7)", async ({ page }) => {
    const { kudo, card } = await openOwnCard(page);
    const heart = heartOf(card);
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    const before = await heartCountOf(card);
    await waitForHydration(heart);

    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(heart).toHaveText(String(before + 1));
    await expect.poll(() => heartRowsOf(kudo.id, viewer.id)).toBe(1);

    await expect(heart).toBeEnabled();
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await expect(heart).toHaveText(String(before));
    await expect.poll(() => heartRowsOf(kudo.id, viewer.id)).toBe(0);
  });

  test("the heart is disabled while its request runs (KB-7)", async ({ page }) => {
    const heart = heartOf((await openOwnCard(page)).card);
    await expect(heart).toBeEnabled();
    await waitForHydration(heart);
    const actions = await holdServerActions(page);
    try {
      await heart.click();
      await expect.poll(() => actions.held()).toBe(1);
      await expect(heart).toBeDisabled();

      actions.release();
      await expect(heart).toBeEnabled();
      await expect(heart).toHaveAttribute("aria-pressed", "true");
    } finally {
      actions.release();
    }
  });

  test("a request that fails leaves the heart and its count as they were (KB-7)", async ({ page }) => {
    const { kudo, card } = await openOwnCard(page);
    const heart = heartOf(card);
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    const before = await heartCountOf(card);
    await waitForHydration(heart);
    const actions = await failServerActions(page);

    await heart.click();
    await expect.poll(() => actions.failed()).toBe(1);

    await expect(heart).toBeEnabled();
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await expect(heart).toHaveText(String(before));
    expect(await heartRowsOf(kudo.id, viewer.id)).toBe(0);
  });
});
