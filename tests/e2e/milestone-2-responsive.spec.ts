import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";

import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";
import { userA } from "../fixtures/synthetic-accounts";
import { boardPath } from "./support/kudos-board-locators";
import { boxOf, rightOf } from "./support/layout-box";
import { clickHydrated } from "./support/milestone-journey-steps";
import { hasSidewaysScroll, jumpToBottom } from "./support/page-scroll";
import { profilePath } from "./support/profile-page-locators";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import { main, navItem, quickActionsButton } from "./support/shell-locators";
import { textsOutsideThePage } from "./support/text-outside-page";

// Milestone 2 gate, the responsive pass of the Phase 17 plan: the board, the
// profile and every modal at a phone, a tablet and the design width, in both
// languages. The tablet width was measured by no earlier test (D-199). Nothing
// is written: the form is not sent and the secret box is not clicked.

const widths = [375, 768, 1440] as const;
const messagesOf = { vi: viMessages, en: enMessages } as const;
type Locale = keyof typeof messagesOf;

// One worker, in order: the account signs in once for the whole file.
test.describe.configure({ mode: "default" });

async function expectNothingSticksOut(page: Page, when: string): Promise<void> {
  expect(await hasSidewaysScroll(page), `the page scrolls sideways ${when}`).toBe(false);
  expect(await textsOutsideThePage(page), `texts outside the page ${when}`).toEqual([]);
}

/** The panel and every control the reader can see in it lie between the edges of the window. */
async function expectFits(panel: Locator, width: number, what: string): Promise<void> {
  await expect(panel, what).toBeVisible();
  const controls = panel.locator('button, input[type="text"], input[type="checkbox"], [contenteditable="true"]');
  for (const target of [panel, ...(await controls.filter({ visible: true }).all())]) {
    const box = await boxOf(target);
    expect(box.x, `${what}: starts inside the window`).toBeGreaterThanOrEqual(0);
    expect(rightOf(box), `${what}: ends inside the window`).toBeLessThanOrEqual(width);
  }
  await expectNothingSticksOut(panel.page(), `with ${what}`);
}

async function openAt(
  { page, context, baseURL }: { page: Page; context: BrowserContext; baseURL: string | undefined },
  { path, width, locale }: { path: string; width: number; locale: Locale },
): Promise<void> {
  if (!baseURL) {
    throw new Error("The Playwright config sets no baseURL.");
  }
  await page.setViewportSize({ width, height: 900 });
  await openHomepageSignedInAs(page, userA.email);
  // Set after the stored session is loaded, which may carry a language cookie of its own.
  await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL }]);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
}

for (const width of widths) {
  for (const locale of ["vi", "en"] as const) {
    const messages = messagesOf[locale];
    const dialogNamed = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

    test(`the board, compose and rules fit a ${width}px window in ${locale} (Phase 17)`, {
      tag: "@phase-17",
    }, async ({ page, context, baseURL }) => {
      test.setTimeout(60_000);
      await openAt({ page, context, baseURL }, { path: boardPath, width, locale });
      await expect(main(page).getByRole("article").first()).toBeVisible();
      await expectNothingSticksOut(page, "at the top of the board");
      await jumpToBottom(page);
      await expectNothingSticksOut(page, "at the bottom of the board");

      await clickHydrated(main(page).getByRole("button", { name: messages.kudos.composePill, exact: true }));
      const compose = dialogNamed(page, messages.compose.title);
      await expectFits(compose, width, "the compose form");
      const send = compose.getByRole("button", { name: messages.compose.send, exact: true });
      await send.scrollIntoViewIfNeeded();
      await expect(send, "the last control can be reached").toBeInViewport({ ratio: 0.99 });

      await compose.getByRole("button", { name: messages.compose.addHashtag, exact: true }).click();
      const list = page.getByRole("listbox", { name: messages.compose.hashtagList, exact: true });
      await expectFits(list, width, "the hashtag list");
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();

      await compose.getByRole("button", { name: messages.compose.link, exact: true }).click();
      const link = dialogNamed(page, messages.compose.linkTitle);
      await expectFits(link, width, "the link dialog");
      await page.keyboard.press("Escape");
      await expect(link).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(compose).toBeHidden();

      await clickHydrated(quickActionsButton(page, locale));
      await navItem(page.locator("body"), messages.shell.rules).click();
      const rules = dialogNamed(page, messages.rules.title);
      await expectFits(rules, width, "the rules panel");
      for (const name of [messages.rules.close, messages.rules.writeKudos]) {
        await expect(rules.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 0.99 });
      }
    });

    test(`the profile and the secret box fit a ${width}px window in ${locale} (Phase 17)`, {
      tag: "@phase-17",
    }, async ({ page, context, baseURL }) => {
      test.setTimeout(60_000);
      await openAt({ page, context, baseURL }, { path: profilePath, width, locale });
      await expect(main(page).getByRole("article").first()).toBeVisible();
      await expect(main(page).getByRole("list", { name: messages.profile.badgesTitle, exact: true })).toBeVisible();
      await expectNothingSticksOut(page, "at the top of the profile");
      await jumpToBottom(page);
      await expectNothingSticksOut(page, "at the bottom of the profile");

      await clickHydrated(main(page).getByRole("button", { name: messages.profile.openSecretBox, exact: true }));
      const secretBox = dialogNamed(page, messages.secretBox.titleBefore);
      await expectFits(secretBox, width, "the secret box");
      const close = secretBox.getByRole("button", { name: messages.secretBox.close, exact: true });
      await close.scrollIntoViewIfNeeded();
      await expect(close).toBeInViewport({ ratio: 0.99 });
    });
  }
}
