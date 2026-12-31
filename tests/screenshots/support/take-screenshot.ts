import path from "node:path";

import { expect, type BrowserContext, type Page } from "@playwright/test";

import enMessages from "../../../messages/en.json";
import viMessages from "../../../messages/vi.json";
import { jumpTo } from "../../e2e/support/page-scroll";
import { waitForFeedToSettle, waitForPictures } from "./wait-for-pictures";

export const messagesOf = { vi: viMessages, en: enMessages } as const;
export type Locale = keyof typeof messagesOf;

// 1440 x 1024 is the size of the design frames.
const heightOf = { 1440: 1024, 768: 1024, 375: 812 } as const;
export type Width = keyof typeof heightOf;

export type Variant = { width: Width; locale: Locale };
export const variants: readonly Variant[] = ([1440, 768, 375] as const).flatMap((width) =>
  (["vi", "en"] as const).map((locale) => ({ width, locale })),
);

/** Ignored by git (.gitignore) and by ESLint. A later run replaces the pictures. */
export const screenshotFolder = path.join(process.cwd(), ".takumi", "state", "milestone-2-screenshots");

export const windowOf = ({ width }: Variant) => ({ width, height: heightOf[width] });

/** Sets the window and stops every request that would leave this machine. */
export async function prepare(page: Page, variant: Variant): Promise<void> {
  await page.setViewportSize(windowOf(variant));
  await page.route(
    (url) => /^https?:$/.test(url.protocol) && !["127.0.0.1", "localhost"].includes(url.hostname),
    (route) => route.abort("blockedbyclient"),
  );
}

export async function chooseLocale(context: BrowserContext, { locale }: Variant, baseURL?: string): Promise<void> {
  if (!baseURL) {
    throw new Error("The Playwright config sets no baseURL.");
  }
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL }]);
}

export async function openInLocale(page: Page, address: string, { locale }: Variant): Promise<void> {
  await page.goto(address);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

/** Takes the window, or the page from its top down to `pageDepth`, once the pictures in the window are drawn. */
export async function take(page: Page, variant: Variant, name: string, pageDepth?: number): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await waitForPictures(page.locator("img"));
  await page.screenshot({
    path: path.join(screenshotFolder, String(variant.width), variant.locale, `${name}.png`),
    ...(pageDepth === undefined
      ? {}
      : { fullPage: true, clip: { x: 0, y: 0, width: variant.width, height: pageDepth } }),
    animations: "disabled",
    caret: "hide",
    scale: "css",
  });
}

// The list of kudos grows each time its end is reached, so a long page is cut here.
const deepestPicture = 15_000;
// More than the distance from the end of the list at which it loads the next cards.
const nearTheEnd = 1_000;

/**
 * Scrolls down window by window, waits at each stop for the pictures there, and
 * takes the part of the page it has been to. A page that ends before
 * `deepestPicture` is taken whole.
 */
export async function takeWholePage(page: Page, variant: Variant, name: string): Promise<void> {
  const { height } = windowOf(variant);
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  let seen = 0;
  while (seen < deepestPicture && seen < (await pageHeight())) {
    await jumpTo(page, seen);
    seen += height;
    if ((await pageHeight()) <= seen + nearTheEnd) {
      await waitForFeedToSettle(page, messagesOf[variant.locale].kudos.loadingMore);
    }
    await waitForPictures(page.locator("img"));
  }
  const depth = Math.min(seen, deepestPicture, await pageHeight());
  await jumpTo(page, 0);
  await take(page, variant, name, depth);
}

/** Takes a dialog that is taller than the window in one picture. */
export async function takeInTallWindow(page: Page, variant: Variant, name: string): Promise<void> {
  await page.setViewportSize({ width: variant.width, height: 1800 });
  await take(page, variant, name);
  await page.setViewportSize(windowOf(variant));
}
