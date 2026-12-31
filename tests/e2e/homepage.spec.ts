import { expect, test, type Locator, type Page } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { boxOf, isMovedOrScaled, rightOf } from "./support/layout-box";
import { hasSidewaysScroll, jumpToBottom, scrollTop } from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import {
  expectArrivalOnKudosBoard,
  kudosPromoBlock,
  main,
  navItem,
  provisionalNoticeText,
  quickActionsButton,
  waitForHydration,
} from "./support/shell-locators";

// Screen i87tDx10uM (Homepage SAA), frame node 2167:9026, rows 3.5, B1 to B4,
// C1, C2 to C2.6, D1 to D2.1. The server of this run has no future event
// start, so the page shows the state after the start (HP-2). HP-1 is covered
// by src/components/home/countdown-tiles.test.tsx.

const account = syntheticAccounts[3];

// Card names: Top Talent is quoted by row C2.1.2. The frame repeats that
// sample text on the other cards, so their names follow the award menu of
// screen zFYDgyj_pD (D-70).
const cards = [
  { slug: "top-talent", name: /^Top Talent$/, clickTarget: "image" },
  { slug: "top-project", name: /^Top Project$/, clickTarget: "name" },
  { slug: "top-project-leader", name: /^Top Project Leader$/, clickTarget: "detail" },
  { slug: "best-manager", name: /^Best Manager$/, clickTarget: "image" },
  { slug: "signature-2025-creator", name: /^Signature 2025 - Creator$/, clickTarget: "name" },
  { slug: "mvp", name: /^MVP/, clickTarget: "detail" },
] as const;

const topTalentDescription = "Vinh danh top cá nhân xuất sắc trên mọi phương diện";
const eventFacts = ["26/12/2025", "Âu Cơ Art Center", "Tường thuật trực tiếp qua sóng Livestream"];

const card = (page: Page, slug: string) =>
  main(page)
    .getByRole("listitem")
    .filter({ has: page.locator(`img[src*="award-${slug}."]`) });

function clickTargetIn(awardCard: Locator, { slug, clickTarget }: (typeof cards)[number]): Locator {
  if (clickTarget === "image") {
    return awardCard.locator(`img[src*="award-${slug}."]`);
  }
  return clickTarget === "name" ? awardCard.getByRole("heading") : awardCard.getByText("Chi tiết", { exact: true });
}

async function columnCount(page: Page): Promise<number> {
  const lefts = new Set<number>();
  for (const { slug } of cards) {
    lefts.add(Math.round((await boxOf(card(page, slug))).x));
  }
  return lefts.size;
}

test.beforeEach(async ({ page }) => {
  await openHomepageSignedInAs(page, account.email);
});

test.describe("hero and countdown after the event start (HP-2)", () => {
  test("shows ROOT FURTHER as the page heading and no provisional notice", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "ROOT FURTHER", exact: true })).toBeVisible();
    await expect(page.getByText(provisionalNoticeText)).toHaveCount(0);
  });

  test("the three tiles show 00 with their labels and never a negative number", async ({ page }) => {
    const timer = main(page).getByRole("timer");

    await expect(timer).toBeVisible();
    await expect(timer).toHaveText(/00\s*DAYS\s*00\s*HOURS\s*00\s*MINUTES/);
    await expect(timer).not.toContainText("-");
  });

  test("the Coming soon label is hidden", async ({ page }) => {
    await expect(main(page).getByRole("timer")).toBeVisible();
    await expect(main(page).getByText("Coming soon", { exact: true })).toBeHidden();
  });
});

test("event info shows the date, the venue and the livestream line as plain text (HP-11)", async ({ page }) => {
  for (const fact of eventFacts) {
    const text = main(page).getByText(fact, { exact: true });
    await expect(text).toBeVisible();
    await expect(text.locator("xpath=ancestor-or-self::*[self::a or self::button or self::input]")).toHaveCount(0);
  }
});

test.describe("hero buttons (HP-3)", () => {
  test("ABOUT AWARDS opens the awards page at the top", async ({ page }) => {
    const aboutAwards = navItem(main(page), "ABOUT AWARDS");
    await expect(aboutAwards).toBeVisible();

    await aboutAwards.click();

    await expect(page).toHaveURL(/\/awards$/);
    await expect.poll(() => scrollTop(page)).toBe(0);
  });

  test("ABOUT KUDOS opens the board", { tag: "@phase-11" }, async ({ page }) => {
    const aboutKudos = navItem(main(page), "ABOUT KUDOS");
    await waitForHydration(aboutKudos);

    await aboutKudos.click();

    await expectArrivalOnKudosBoard(page);
  });
});

test.describe("award cards (C1, C2)", () => {
  test("the section opens with its caption and heading", async ({ page }) => {
    await expect(main(page).getByText("Sun* annual awards 2025", { exact: true })).toBeVisible();
    await expect(main(page).getByRole("heading", { name: "Hệ thống giải thưởng", exact: true })).toBeVisible();
  });

  test("six cards stand in catalogue order, each with image, name and Chi tiết", async ({ page }) => {
    const positions: { x: number; y: number }[] = [];
    for (const { slug, name } of cards) {
      const awardCard = card(page, slug);
      await expect(awardCard).toHaveCount(1);
      await expect(awardCard.getByRole("heading")).toHaveText(name);
      await expect(awardCard.getByText("Chi tiết", { exact: true })).toBeVisible();
      const box = await boxOf(awardCard);
      positions.push({ x: Math.round(box.x), y: Math.round(box.y) });
    }

    const readingOrder = [...positions].sort((a, b) => a.y - b.y || a.x - b.x);
    expect(positions).toEqual(readingOrder);
    await expect(main(page).getByRole("listitem").filter({ has: page.locator('img[src*="award-"]') })).toHaveCount(6);
  });

  for (const awardCard of cards) {
    const { slug, clickTarget } = awardCard;
    test(`the ${clickTarget} of the ${slug} card opens /awards#${slug} at that award (HP-4)`, async ({ page }) => {
      const target = clickTargetIn(card(page, slug), awardCard);
      await expect(target).toBeVisible();

      await target.click();

      await expect(page).toHaveURL(new RegExp(`/awards#${slug}$`));
      await expect(page.locator(`[id="${slug}"]`)).toBeInViewport();
    });
  }

  test("the Top Talent description is quoted from the spec and clamped to two lines (HP-5)", async ({ page }) => {
    const description = card(page, "top-talent").getByText(topTalentDescription, { exact: true });

    await expect(description).toBeVisible();
    await expect(description).toHaveCSS("-webkit-line-clamp", "2");
    await expect(description).toHaveCSS("overflow-y", "hidden");
  });

  test("a description never takes more than two lines on a narrow screen (HP-5)", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const description = card(page, "top-talent").getByText(topTalentDescription, { exact: true });
    await expect(description).toBeVisible();

    const lines = await description.evaluate((element) => {
      const style = getComputedStyle(element);
      const statedLineHeight = Number.parseFloat(style.lineHeight);
      // "normal" has no number; one and a half times the font size is never less than it.
      const lineHeight = Number.isFinite(statedLineHeight) ? statedLineHeight : Number.parseFloat(style.fontSize) * 1.5;
      return element.getBoundingClientRect().height / lineHeight;
    });

    expect(lines).toBeLessThanOrEqual(2.1);
  });

  test("a card lifts on hover and settles back afterwards (HP-6)", async ({ page }) => {
    const awardCard = card(page, "top-talent");
    await expect(awardCard).toBeVisible();
    await awardCard.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await expect.poll(() => isMovedOrScaled(awardCard)).toBe(false);

    await awardCard.hover();
    await expect.poll(() => isMovedOrScaled(awardCard)).toBe(true);

    await page.mouse.move(2, 2);
    await expect.poll(() => isMovedOrScaled(awardCard)).toBe(false);
  });

  for (const [width, columns] of [
    [1440, 3],
    [1024, 3],
    [1023, 2],
    [768, 2],
    [767, 1],
    [375, 1],
  ]) {
    test(`the grid has ${columns} column(s) at ${width}px (HP-7)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });

      await expect(card(page, "top-talent")).toBeVisible();
      await expect.poll(() => columnCount(page)).toBe(columns);
    });
  }
});

test.describe("Sun* Kudos block (HP-8)", () => {
  test("shows the caption, the heading and the text of the frame", async ({ page }) => {
    const block = kudosPromoBlock(page);

    await expect(block.getByText("Phong trào ghi nhận", { exact: true })).toBeVisible();
    await expect(block.getByText("Sun* Kudos", { exact: true })).toBeVisible();
    await expect(block).toContainText("ĐIỂM MỚI CỦA SAA 2025");
    await expect(block).toContainText("Hoạt động ghi nhận và cảm ơn đồng nghiệp");
  });

  test("Chi tiết opens the board", { tag: "@phase-11" }, async ({ page }) => {
    const detail = navItem(kudosPromoBlock(page), "Chi tiết");
    await waitForHydration(detail);

    await detail.click();

    await expectArrivalOnKudosBoard(page);
  });
});

test("the floating button is still on screen at the end of the page (HP-9)", async ({ page }) => {
  await expect(quickActionsButton(page)).toBeVisible();

  await jumpToBottom(page);

  expect(await scrollTop(page)).toBeGreaterThan(0);
  await expect(quickActionsButton(page)).toBeInViewport();
});

for (const width of [375, 767]) {
  test(`the page does not scroll sideways at ${width}px and the event text stays inside it (HP-10)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await expect(main(page).getByRole("timer")).toBeVisible();

    expect(await hasSidewaysScroll(page)).toBe(false);
    for (const fact of eventFacts) {
      expect(rightOf(await boxOf(main(page).getByText(fact, { exact: true })))).toBeLessThanOrEqual(width);
    }
  });
}
