import type { Page } from "@playwright/test";

/**
 * The visible texts whose glyphs run past the left or right edge of the page.
 * A page can hide such text without a sideways scroll when a clipping box cuts
 * it, so the scroll width alone does not show it. Text inside a row that
 * scrolls sideways on purpose is left out: the reader can reach it.
 */
export const textsOutsideThePage = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const pageWidth = document.documentElement.clientWidth;
    const isInsideSidewaysScroller = (element: Element) => {
      for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
        if (["auto", "scroll"].includes(getComputedStyle(node).overflowX)) {
          return true;
        }
      }
      return false;
    };

    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? "";
      const holder = node.parentElement;
      if (!text || !holder || holder.closest('[aria-hidden="true"], script, style, noscript')) {
        continue;
      }
      if (!holder.checkVisibility({ visibilityProperty: true }) || isInsideSidewaysScroller(holder)) {
        continue;
      }
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      if (box.width > 0 && (box.left < -1 || box.right > pageWidth + 1)) {
        found.push(text.slice(0, 60));
      }
    }
    return found;
  });
