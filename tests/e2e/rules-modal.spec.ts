import { expect, test, type Locator, type Page } from "@playwright/test";

import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { seededBadges } from "../fixtures/synthetic-kudos-states";
import { dimmingOverPage, isModal } from "./support/kudo-compose-locators";
import { boxOf, rightOf } from "./support/layout-box";
import { hasSidewaysScroll, jumpTo, scrollTop } from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { closeRulesButton as closeButton, openRulesPanel as openRules, rulesTitle } from "./support/rules-panel-locators";
import { comingSoonVi, expectComposeModalOpen, navItem, quickActionsButton, toast } from "./support/shell-locators";
import { textsOutsideThePage } from "./support/text-outside-page";

// Screen b1Filzi9i6. The texts are the text nodes of the frame (A-21), not layer names.

const rulesTexts = [
  "NGƯỜI NHẬN KUDOS: HUY HIỆU HERO CHO NHỮNG ẢNH HƯỞNG TÍCH CỰC",
  "Dựa trên số lượng đồng đội gửi trao Kudos, bạn sẽ sở hữu Huy hiệu Hero tương ứng, được hiển thị trực tiếp cạnh tên profile",
  "NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON, NHẬN NGAY PHẦN QUÀ BÍ ẨN",
  "Mỗi lời Kudos bạn gửi sẽ được đăng tải trên hệ thống và nhận về những lượt ❤️ từ cộng đồng Sunner. Cứ mỗi 5 lượt ❤️, bạn sẽ được mở 1 Secret Box, với cơ hội nhận về một trong 6 icon độc quyền của SAA.",
  "Những Sunner thu thập trọn bộ 6 icon sẽ nhận về một phần quà bí ẩn từ SAA 2025.",
  "KUDOS QUỐC DÂN",
];
const lastParagraph =
  "5 Kudos nhận về nhiều ❤️ nhất toàn Sun* sẽ chính thức trở thành Kudos Quốc Dân và được trao phần quà đặc biệt từ SAA 2025: Root Further.";
const heroLevels = ["New Hero", "Rising Hero", "Super Hero", "Legend Hero"];

const account = syntheticAccounts[2];

const writeButton = (dialog: Locator) => dialog.getByRole("button", { name: "Viết KUDOS", exact: true });
/** The floating menu may stay open behind the panel or close: no criterion decides it. */
const opener = (page: Page) => quickActionsButton(page).or(navItem(page.locator("body"), rulesTitle));

test.use({ viewport: { width: 1440, height: 1024 } });

test.describe("rules panel", { tag: "@phase-14" }, () => {
  test.beforeEach(async ({ page }) => {
    await openHomepageSignedInAs(page, account.email);
  });

  test("shows the frame's title, texts, four hero levels and six badges over a dimmed page (RL-1)", async ({ page }) => {
    const dialog = await openRules(page);

    expect(await isModal(dialog)).toBe(true);
    expect(await dimmingOverPage(page)).toBeGreaterThan(0);
    await expect(dialog.getByRole("heading", { name: rulesTitle, exact: true })).toBeVisible();
    for (const text of [...rulesTexts, lastParagraph]) {
      await expect(dialog.getByText(text, { exact: true })).toHaveCount(1);
    }
    for (const level of heroLevels) {
      await expect(dialog, level).toContainText(level);
    }
    for (const { name } of seededBadges) {
      await expect(dialog.getByRole("img", { name: new RegExp(`^${name}$`, "i") }), name).toHaveCount(1);
    }
  });

  test("scrolls inside a low window while both buttons stay in view (RL-1)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    const dialog = await openRules(page);
    const end = dialog.getByText(lastParagraph, { exact: true });
    await expect(end).not.toBeInViewport();

    await end.scrollIntoViewIfNeeded();

    await expect(end).toBeInViewport({ ratio: 0.99 });
    await expect(closeButton(dialog)).toBeInViewport({ ratio: 0.99 });
    await expect(writeButton(dialog)).toBeInViewport({ ratio: 0.99 });
  });

  test("Đóng closes the panel and leaves the page where it was (RL-2)", async ({ page }) => {
    await jumpTo(page, 600);
    const topBefore = await scrollTop(page);
    const addressBefore = page.url();
    expect(topBefore).toBeGreaterThan(0);
    const dialog = await openRules(page);

    await closeButton(dialog).click();

    await expect(dialog).toBeHidden();
    expect(await scrollTop(page)).toBe(topBefore);
    expect(page.url()).toBe(addressBefore);
  });

  test("Viết KUDOS closes the panel and opens the compose modal (RL-3)", async ({ page }) => {
    const addressBefore = page.url();
    const dialog = await openRules(page);

    await writeButton(dialog).click();

    await expectComposeModalOpen(page, addressBefore);
    await expect(dialog).toBeHidden();
  });

  test("a click on the backdrop closes the panel, and a click inside does not (RL-4)", async ({ page }) => {
    const dialog = await openRules(page);
    await dialog.getByText(rulesTexts[0], { exact: true }).click();
    await expect(dialog).toBeVisible();

    // The left edge of the window, clear of a panel that is centred or at the right side.
    await page.mouse.click(40, 500);

    await expect(dialog).toBeHidden();
    expect(await toast(page, comingSoonVi).count()).toBe(0);
  });

  test("the focus stays in the panel, and Esc closes it and gives the focus back (RL-4, CM-8)", async ({ page }) => {
    const dialog = await openRules(page);
    const focusIsInside = () => dialog.evaluate((element) => element.contains(document.activeElement));
    await expect.poll(focusIsInside).toBe(true);
    for (let stop = 1; stop <= 5; stop += 1) {
      await page.keyboard.press("Tab");
      expect(await focusIsInside(), `inside after Tab number ${stop}`).toBe(true);
    }

    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    await expect(opener(page)).toBeFocused();
  });

  test("fits a 375px window (RL-1)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const dialog = await openRules(page);

    for (const button of [closeButton(dialog), writeButton(dialog)]) {
      await expect(button).toBeInViewport({ ratio: 0.99 });
      expect(rightOf(await boxOf(button))).toBeLessThanOrEqual(375);
    }
    expect(await hasSidewaysScroll(page)).toBe(false);
    expect(await textsOutsideThePage(page)).toEqual([]);
  });
});
