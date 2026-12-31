import { expect, test, type Page } from "@playwright/test";

import { expectPictureShown, waitForPictures } from "./support/wait-for-pictures";

// Shows that the wait before a screenshot can fail. The page is made here and
// its one picture is answered by the test, so nothing of the app is involved.

const address = "http://127.0.0.1:3100/picture-of-the-readiness-check.svg";
const body = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>';

const openPageWithLazyPicture = (page: Page, distanceFromTop: number) =>
  page.setContent(
    `<div style="height:${distanceFromTop}px"></div><img src="${address}" alt="" width="40" height="40" loading="lazy">`,
    { waitUntil: "domcontentloaded" },
  );

test("a lazy picture that arrives late holds the screenshot back until it is drawn", async ({ page }) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(address, async (route) => {
    await released;
    await route.fulfill({ contentType: "image/svg+xml", body });
  });
  await openPageWithLazyPicture(page, 0);
  const picture = page.locator("img");

  await expect(waitForPictures(picture, 1_000)).rejects.toThrow(/not drawn/);
  release();
  await expectPictureShown(picture);

  expect(await picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(40);
});

test("a broken picture fails inside the window and is left out below it", async ({ page }) => {
  await page.route(address, (route) => route.abort("failed"));
  await openPageWithLazyPicture(page, 9_000);
  const picture = page.locator("img");

  await waitForPictures(picture, 1_000);
  await picture.scrollIntoViewIfNeeded();

  await expect(waitForPictures(picture, 1_000)).rejects.toThrow(/not drawn/);
});
