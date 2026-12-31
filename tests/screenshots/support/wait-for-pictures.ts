import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Waits until every given picture inside the window is loaded and decoded, and
 * fails with the addresses of those that are not. A broken picture never
 * passes. A picture outside the window or not drawn is left out, because a
 * lazy one does not start to load there.
 */
export async function waitForPictures(pictures: Locator, timeout = 10_000): Promise<void> {
  await expect
    .poll(() => pictures.evaluateAll(unfinishedInWindow), { message: "pictures in the window that are not drawn", timeout })
    .toEqual([]);
}

/** For a picture the screenshot is about: it must also be there, visible and inside the window. */
export async function expectPictureShown(picture: Locator): Promise<void> {
  await expect(picture).toBeVisible();
  await expect(picture).toBeInViewport({ ratio: 0.9 });
  await waitForPictures(picture);
}

/** Waits until the list of kudos has stopped adding cards at the current scroll position. */
export async function waitForFeedToSettle(page: Page, loadingText: string): Promise<void> {
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  await expect(async () => {
    const before = await pageHeight();
    await page.waitForTimeout(500);
    expect(await pageHeight(), "the page keeps its height").toBe(before);
    expect(await page.getByText(loadingText, { exact: true }).count(), "no page of kudos is loading").toBe(0);
  }).toPass({ timeout: 15_000 });
}

// Runs in the browser, so it may use nothing from outside itself.
async function unfinishedInWindow(elements: (HTMLElement | SVGElement)[]): Promise<string[]> {
  const images = elements.filter((element) => element instanceof HTMLImageElement);
  if (images.length === 0) {
    return [];
  }
  const entries = await new Promise<IntersectionObserverEntry[]>((resolve) => {
    const observer = new IntersectionObserver((found) => {
      observer.disconnect();
      resolve(found);
    });
    images.forEach((image) => observer.observe(image));
  });
  const inWindow = new Set(entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target));
  const states = await Promise.all(
    images
      .filter((image) => inWindow.has(image))
      .map(async (image) => {
        const isDrawn =
          image.complete &&
          image.naturalWidth > 0 &&
          (await Promise.race([
            image.decode().then(
              () => true,
              () => false,
            ),
            new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2_000)),
          ]));
        return isDrawn ? null : image.currentSrc || image.src;
      }),
  );
  return states.filter((address) => address !== null);
}
