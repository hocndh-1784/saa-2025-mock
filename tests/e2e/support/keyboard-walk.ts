import { expect, type Locator, type Page } from "@playwright/test";

/** Presses Shift+Tab until the target holds the focus, a bounded number of stops back. */
export async function shiftTabTo(page: Page, target: Locator, maxStops: number): Promise<void> {
  await expect(target).toBeVisible();
  for (let stop = 0; stop < maxStops; stop += 1) {
    await page.keyboard.press("Shift+Tab");
    if (await target.evaluate((element) => element === document.activeElement)) {
      return;
    }
  }
  await expect(target).toBeFocused();
}

/**
 * The focus ring as an outline only. A control that always carries a box
 * shadow would satisfy a check that also accepts a shadow, ring or no ring.
 */
export async function expectOutlineRing(target: Locator): Promise<void> {
  await expect(target).toBeFocused();
  const outline = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(outline.style, "a focused control shows an outline").not.toBe("none");
  expect(outline.width, "the outline has a width").toBeGreaterThan(0);
}
