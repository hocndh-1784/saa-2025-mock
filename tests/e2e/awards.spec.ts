import { expect, test, type Locator, type Page } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import {
  bottomOf,
  boxOf,
  colourOf,
  expectColour,
  expectNear,
  isSameColour,
  rightOf,
  type Box,
  type Rgba,
} from "./support/layout-box";
import {
  distinctRecordedScrollPositions,
  hasSidewaysScroll,
  jumpTo,
  scrollTop,
  startRecordingScroll,
  waitForScrollToSettle,
} from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import {
  expectArrivalOnKudosBoard,
  header,
  kudosPromoBlock,
  main,
  navItem,
  provisionalNoticeText,
  waitForHydration,
} from "./support/shell-locators";

// Screen zFYDgyj_pD (Hệ thống giải), frame node 313:8436. Names, quantities
// and values are the adopted list of AW-1 (Q10); the frame repeats the Top
// Talent sample on four blocks. Labels are quoted from the frame text nodes.

const account = syntheticAccounts[4];
const gold: Rgba = [255, 234, 158, 255];
const viewport = { width: 1440, height: 1024 };

type Award = {
  slug: string;
  menuName: string;
  title: string;
  quantity: string;
  unit: string;
  values: string[];
};

const awards: Award[] = [
  {
    slug: "top-talent",
    menuName: "Top Talent",
    title: "Top Talent",
    quantity: "10",
    unit: "Cá nhân",
    values: ["7.000.000 VNĐ"],
  },
  {
    slug: "top-project",
    menuName: "Top Project",
    title: "Top Project",
    quantity: "02",
    unit: "Tập thể",
    values: ["15.000.000 VNĐ"],
  },
  {
    slug: "top-project-leader",
    menuName: "Top Project Leader",
    title: "Top Project Leader",
    quantity: "03",
    unit: "Cá nhân",
    values: ["7.000.000 VNĐ"],
  },
  {
    slug: "best-manager",
    menuName: "Best Manager",
    title: "Best Manager",
    quantity: "01",
    unit: "Cá nhân",
    values: ["10.000.000 VNĐ"],
  },
  {
    slug: "signature-2025-creator",
    menuName: "Signature 2025 - Creator",
    title: "Signature 2025 - Creator",
    quantity: "01",
    unit: "Cá nhân hoặc tập thể",
    values: ["5.000.000 VNĐ", "8.000.000 VNĐ"],
  },
  {
    slug: "mvp",
    menuName: "MVP",
    title: "MVP (Most Valuable Person)",
    quantity: "01",
    unit: "Cá nhân",
    values: ["15.000.000 VNĐ"],
  },
];

const firstAward = awards[0];
const everyAmount = ["5.000.000 VNĐ", "7.000.000 VNĐ", "8.000.000 VNĐ", "10.000.000 VNĐ", "15.000.000 VNĐ"];

const escapeForRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const awardBySlug = (slug: string) => {
  const award = awards.find((entry) => entry.slug === slug);
  if (!award) {
    throw new Error(`No award with the slug ${slug} in this spec.`);
  }
  return award;
};

const section = (page: Page, slug: string) => page.locator(`[id="${slug}"]`);
const titleOf = (page: Page, award: Award) =>
  section(page, award.slug).getByRole("heading", { name: award.title, exact: true });
const imageOf = (page: Page, slug: string) => section(page, slug).locator(`img[src*="award-${slug}."]`);
const menuItem = (page: Page, award: Award) => main(page).getByRole("link", { name: award.menuName, exact: true });

async function expectOnlySelected(page: Page, slug: string): Promise<void> {
  for (const award of awards) {
    const item = menuItem(page, award);
    if (award.slug === slug) {
      await expect(item).toHaveAttribute("aria-current", /^(true|location)$/);
    } else {
      await expect(item).not.toHaveAttribute("aria-current", /^(true|location|page)$/);
    }
  }
}

async function expectTitleBelowHeader(page: Page, award: Award): Promise<void> {
  await expect(titleOf(page, award)).toBeInViewport();
  await waitForScrollToSettle(page);
  const [headerBox, titleBox] = [await boxOf(header(page)), await boxOf(titleOf(page, award))];
  expect(titleBox.y).toBeGreaterThanOrEqual(bottomOf(headerBox));
  await expect(titleOf(page, award)).toBeInViewport();
}

function isUnderlined(item: Locator): Promise<boolean> {
  return item.evaluate((element) =>
    [element, ...element.querySelectorAll("*")].some((node) => {
      const style = getComputedStyle(node);
      const hasBottomBorder =
        style.borderBottomStyle !== "none" &&
        style.borderBottomWidth !== "0px" &&
        !["transparent", "rgba(0, 0, 0, 0)"].includes(style.borderBottomColor);
      return style.textDecorationLine.includes("underline") || hasBottomBorder;
    }),
  );
}

async function openAwards(page: Page, hash = ""): Promise<void> {
  await page.goto(`/awards${hash}`);
  await page.mouse.move(0, 0);
  await expect(menuItem(page, firstAward)).toBeVisible();
}

test.use({ viewport });

test.beforeEach(async ({ page }) => {
  await openHomepageSignedInAs(page, account.email);
});

test.describe("page head (rows A and B)", () => {
  test("shows the key visual, the caption and the page heading, and no provisional notice", async ({ page }) => {
    await page.goto("/awards");

    await expect(
      page.getByRole("heading", { level: 1, name: "Hệ thống giải thưởng SAA 2025", exact: true }),
    ).toBeVisible();
    await expect(main(page).getByText(/^Sun\* annual awards 2025$/i)).toBeVisible();
    await expect(page.getByRole("img", { name: "Keyvisual Sun* Annual Award 2025", exact: true })).toBeVisible();
    await expect(page.getByText(provisionalNoticeText)).toHaveCount(0);
  });
});

test.describe("award list (AW-1)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/awards");
  });

  test("six award blocks stand in catalogue order under their own ids", async ({ page }) => {
    const tops: number[] = [];
    for (const award of awards) {
      await expect(section(page, award.slug)).toHaveCount(1);
      tops.push((await boxOf(titleOf(page, award))).y);
    }

    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(awards.length);
    await expect(main(page).locator('img[src*="award-"]')).toHaveCount(awards.length);
  });

  for (const award of awards) {
    test(`${award.title} shows its image, ${award.quantity} ${award.unit} and ${award.values.join(" / ")}`, async ({
      page,
    }) => {
      const block = section(page, award.slug);

      await expect(titleOf(page, award)).toBeVisible();
      await expect(imageOf(page, award.slug)).toBeVisible();
      await expect(block).toHaveText(
        new RegExp(`Số lượng giải thưởng:\\s*${award.quantity}\\s*${escapeForRegex(award.unit)}`),
      );
      for (const value of award.values) {
        await expect(block).toHaveText(new RegExp(`Giá trị giải thưởng:\\s*${escapeForRegex(value)}`));
      }
      for (const amount of everyAmount.filter((entry) => !award.values.includes(entry))) {
        await expect(block).not.toHaveText(new RegExp(`(?<![\\d.])${escapeForRegex(amount)}`));
      }
    });
  }

  test("Top Talent and Signature carry the description text of the frame", async ({ page }) => {
    await expect(section(page, "top-talent")).toContainText(
      "Giải thưởng Top Talent vinh danh những cá nhân xuất sắc toàn diện",
    );
    await expect(section(page, "signature-2025-creator")).toContainText(
      "Giải thưởng Signature vinh danh cá nhân hoặc tập thể thể hiện tinh thần đặc trưng mà Sun* hướng tới",
    );
  });

  test("Signature shows the individual and the team value separated by Hoặc (AW-7)", async ({ page }) => {
    const block = section(page, "signature-2025-creator");

    await expect(block).toHaveText(
      /Giá trị giải thưởng:\s*5\.000\.000 VNĐ\s*cho giải cá nhân\s*Hoặc\s*Giá trị giải thưởng:\s*8\.000\.000 VNĐ\s*cho giải tập thể/,
    );
    await expect(block.getByText("Hoặc", { exact: true })).toHaveCount(1);
  });

  test("no other award shows Hoặc or a second value (AW-7)", async ({ page }) => {
    for (const award of awards.filter((entry) => entry.values.length === 1)) {
      const block = section(page, award.slug);
      await expect(block).toBeVisible();
      const text = (await block.textContent()) ?? "";
      expect(text).not.toContain("Hoặc");
      expect(text.split("Giá trị giải thưởng:").length - 1).toBe(1);
    }
  });
});

test.describe("arriving on the page (AW-3, AW-4, AW-6)", () => {
  for (const award of awards) {
    test(`#${award.slug} scrolls to ${award.title}, keeps its title below the header and selects its menu item`, async ({
      page,
    }) => {
      await openAwards(page, `#${award.slug}`);

      await expectOnlySelected(page, award.slug);
      await expectTitleBelowHeader(page, award);
    });
  }

  test("without a hash the page is at the top and Top Talent is selected", async ({ page }) => {
    await openAwards(page);

    await expectOnlySelected(page, "top-talent");
    expect(await scrollTop(page)).toBe(0);
  });

  for (const hash of ["#no-such-award", "#TOP-PROJECT", "#top-project-", "#mvp/extra", "#"]) {
    test(`the unknown hash "${hash}" leaves the page at the top with Top Talent selected`, async ({ page }) => {
      await openAwards(page, hash);

      await expectOnlySelected(page, "top-talent");
      await waitForScrollToSettle(page);
      expect(await scrollTop(page)).toBe(0);
    });
  }
});

test.describe("award menu (AW-2, AW-5, AW-6)", () => {
  test("lists the six awards in catalogue order", async ({ page }) => {
    await openAwards(page);

    const tops: number[] = [];
    for (const award of awards) {
      tops.push((await boxOf(menuItem(page, award))).y);
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(awards.length);
  });

  for (const slug of ["best-manager", "signature-2025-creator", "top-project"]) {
    test(`a click on ${slug} scrolls to that award below the header and selects the item`, async ({ page }) => {
      const award = awardBySlug(slug);
      await openAwards(page);
      await waitForHydration(menuItem(page, award));

      await menuItem(page, award).click();

      await expectTitleBelowHeader(page, award);
      await expectOnlySelected(page, slug);
    });
  }

  test("a click back on Top Talent from the end of the list returns to the first award", async ({ page }) => {
    await openAwards(page, "#mvp");
    await expectOnlySelected(page, "mvp");
    await waitForHydration(menuItem(page, firstAward));

    await menuItem(page, firstAward).click();

    await expectTitleBelowHeader(page, firstAward);
    await expectOnlySelected(page, "top-talent");
  });

  test("the scroll to an award is animated, not a jump", async ({ page }) => {
    const award = awardBySlug("signature-2025-creator");
    await openAwards(page);
    await waitForHydration(menuItem(page, award));
    await startRecordingScroll(page);

    await menuItem(page, award).click();

    await expectTitleBelowHeader(page, award);
    expect(await distinctRecordedScrollPositions(page)).toBeGreaterThanOrEqual(4);
  });

  test("the selected item is gold and underlined, the others are neither", async ({ page }) => {
    await openAwards(page, "#best-manager");
    await expectOnlySelected(page, "best-manager");

    const selected = menuItem(page, awardBySlug("best-manager"));
    await expectColour(selected, "color", gold);
    expect(await isUnderlined(selected)).toBe(true);
    for (const award of awards.filter((entry) => entry.slug !== "best-manager")) {
      expect(isSameColour(await colourOf(menuItem(page, award), "color"), gold)).toBe(false);
      expect(await isUnderlined(menuItem(page, award))).toBe(false);
    }
  });

  test("scrolling by hand moves the selection to the award in view", async ({ page }) => {
    await openAwards(page);
    await waitForHydration(menuItem(page, firstAward));

    for (const slug of ["top-project-leader", "best-manager", "top-project"]) {
      const block = await boxOf(section(page, slug));
      const blockCentre = block.y + (await scrollTop(page)) + block.height / 2;
      await jumpTo(page, blockCentre - viewport.height / 2);
      await expectOnlySelected(page, slug);
    }

    await jumpTo(page, 0);
    await expectOnlySelected(page, "top-talent");
  });
});

test.describe("Awards Information in the header (AW-9)", () => {
  test("a click on it returns to the top, clears the hash and selects Top Talent", async ({ page }) => {
    await openAwards(page, "#mvp");
    await expectOnlySelected(page, "mvp");
    const current = navItem(header(page), "Awards Information");
    await expect(current).toHaveAttribute("aria-current", "page");
    await waitForHydration(current);

    await current.click();

    await expect.poll(() => scrollTop(page)).toBe(0);
    await expect(page).toHaveURL(/\/awards$/);
    await expectOnlySelected(page, "top-talent");
  });
});

test("Chi tiết in the Sun* Kudos block opens the board (AW-8)", { tag: "@phase-11" }, async ({ page }) => {
  await page.goto("/awards");
  const detail = navItem(kudosPromoBlock(page), "Chi tiết");
  await waitForHydration(detail);

  await detail.click();

  await expectArrivalOnKudosBoard(page);
});

test.describe("layout at 1440px, positions from the frame nodes", () => {
  test("the menu is a column to the left of the award list", async ({ page }) => {
    await openAwards(page);

    const menuBoxes: Box[] = [];
    for (const award of awards) {
      menuBoxes.push(await boxOf(menuItem(page, award)));
    }
    for (const menuBox of menuBoxes) {
      expectNear(menuBox.x, menuBoxes[0].x);
    }
    const menuRight = Math.max(...menuBoxes.map(rightOf));
    for (const award of awards) {
      expect((await boxOf(imageOf(page, award.slug))).x).toBeGreaterThanOrEqual(menuRight);
      expect((await boxOf(titleOf(page, award))).x).toBeGreaterThanOrEqual(menuRight);
    }
  });

  test("image and text stand side by side and swap sides from one award to the next", async ({ page }) => {
    await openAwards(page);

    for (const [index, award] of awards.entries()) {
      const [imageBox, titleBox] = [await boxOf(imageOf(page, award.slug)), await boxOf(titleOf(page, award))];
      expectNear(imageBox.width, 336);
      expectNear(imageBox.height, 336);
      if (index % 2 === 0) {
        expect(rightOf(imageBox)).toBeLessThanOrEqual(titleBox.x);
      } else {
        expect(rightOf(titleBox)).toBeLessThanOrEqual(imageBox.x);
      }
    }
  });
});

test.describe("smaller screens (AW-10)", () => {
  for (const width of [1023, 768]) {
    test(`at ${width}px the menu is one scrollable row above the list`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openAwards(page);

      const menuBoxes: Box[] = [];
      for (const award of awards) {
        menuBoxes.push(await boxOf(menuItem(page, award)));
      }
      for (const menuBox of menuBoxes) {
        expectNear(menuBox.y, menuBoxes[0].y, 2);
      }
      const rowBottom = Math.max(...menuBoxes.map(bottomOf));
      expect((await boxOf(titleOf(page, firstAward))).y).toBeGreaterThanOrEqual(rowBottom);
      expect((await boxOf(imageOf(page, firstAward.slug))).y).toBeGreaterThanOrEqual(rowBottom);

      const scrollsSideways = await menuItem(page, firstAward).evaluate((element) => {
        for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
          const overflow = getComputedStyle(node).overflowX;
          if (overflow === "auto" || overflow === "scroll") {
            return true;
          }
        }
        return false;
      });
      expect(scrollsSideways).toBe(true);
      expect(await hasSidewaysScroll(page)).toBe(false);
    });
  }

  test("at 1024px the menu is still a column beside the list", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await openAwards(page);

    const [first, second] = [await boxOf(menuItem(page, awards[0])), await boxOf(menuItem(page, awards[1]))];
    expectNear(first.x, second.x);
    expect(second.y).toBeGreaterThanOrEqual(bottomOf(first));
    expect(await hasSidewaysScroll(page)).toBe(false);
  });

  for (const width of [767, 375]) {
    test(`at ${width}px every award stacks its image over its text and the page does not scroll sideways`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await openAwards(page);

      for (const award of awards) {
        const [imageBox, titleBox] = [await boxOf(imageOf(page, award.slug)), await boxOf(titleOf(page, award))];
        expect(bottomOf(imageBox)).toBeLessThanOrEqual(titleBox.y);
        expect(rightOf(imageBox)).toBeLessThanOrEqual(width);
      }
      expect(await hasSidewaysScroll(page)).toBe(false);
    });
  }

  test("at 768px image and text are still side by side", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await openAwards(page);

    const [imageBox, titleBox] = [
      await boxOf(imageOf(page, firstAward.slug)),
      await boxOf(titleOf(page, firstAward)),
    ];
    expect(rightOf(imageBox)).toBeLessThanOrEqual(titleBox.x);
  });
});
