import type { Page } from "@playwright/test";

export const scrollTop = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Scrolls without animation, the way a hand on the wheel ends up somewhere. */
export async function jumpTo(page: Page, top: number): Promise<void> {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
}

export async function jumpToBottom(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
}

/** Resolves once the scroll position has not moved for twelve animation frames. */
export async function waitForScrollToSettle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = window.scrollY;
        let stillFrames = 0;
        const check = () => {
          if (window.scrollY === last) {
            stillFrames += 1;
          } else {
            stillFrames = 0;
            last = window.scrollY;
          }
          if (stillFrames >= 12) {
            resolve();
          } else {
            requestAnimationFrame(check);
          }
        };
        requestAnimationFrame(check);
      }),
  );
}

export const hasSidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

type ScrollRecorderWindow = Window & { recordedScrollPositions?: number[] };

/** Starts noting the scroll position on every animation frame. */
export async function startRecordingScroll(page: Page): Promise<void> {
  await page.evaluate(() => {
    const recorder = window as ScrollRecorderWindow;
    recorder.recordedScrollPositions = [];
    const note = () => {
      recorder.recordedScrollPositions?.push(Math.round(window.scrollY));
      requestAnimationFrame(note);
    };
    requestAnimationFrame(note);
  });
}

export const distinctRecordedScrollPositions = (page: Page) =>
  page.evaluate(() => new Set((window as ScrollRecorderWindow).recordedScrollPositions ?? []).size);
