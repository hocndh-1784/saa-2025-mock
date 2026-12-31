import { expect, test, type Locator, type Page } from "@playwright/test";

import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";
import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import { boxOf, rightOf } from "./support/layout-box";
import { hasSidewaysScroll, jumpToBottom } from "./support/page-scroll";
import { openHomepageSignedInAs } from "./support/reuse-signed-in-session";
import {
  accountButton,
  footer,
  header,
  headerLinkNames,
  languageButton,
  navItem,
  openMenu,
  quickActionsButton,
  waitForHydration,
} from "./support/shell-locators";
import { loginButton } from "./support/sign-in-as";
import { textsOutsideThePage } from "./support/text-outside-page";

// Milestone 1 gate, the responsive pass of the Phase 8 plan (HP-10, AW-10):
// the three pages at a phone, a tablet and the design width, in both languages.
// English runs longer than Vietnamese in places, so each language is measured.

const account = syntheticAccounts[8];
const widths = [375, 768, 1440] as const;
const messagesOf = { vi: viMessages, en: enMessages } as const;
const pagesUnderTest = [
  { path: "/login", signedIn: false },
  { path: "/", signedIn: true },
  { path: "/awards", signedIn: true },
] as const;

// One worker, in order: the account signs in once for the whole file.
test.describe.configure({ mode: "default" });

async function expectInsideWidth(target: Locator, width: number, what: string): Promise<void> {
  const box = await boxOf(target);
  expect(box.x, `${what} starts inside the page`).toBeGreaterThanOrEqual(0);
  expect(rightOf(box), `${what} ends inside the page`).toBeLessThanOrEqual(width);
}

async function expectNothingSticksOut(page: Page, when: string): Promise<void> {
  expect(await hasSidewaysScroll(page), `the page scrolls sideways ${when}`).toBe(false);
  expect(await textsOutsideThePage(page), `texts outside the page ${when}`).toEqual([]);
}

for (const width of widths) {
  for (const locale of ["vi", "en"] as const) {
    for (const { path, signedIn } of pagesUnderTest) {
      test(`${path} fits a ${width}px window in ${locale} (HP-10, AW-10)`, async ({ page, context, baseURL }) => {
        if (!baseURL) {
          throw new Error("The Playwright config sets no baseURL.");
        }
        const messages = messagesOf[locale];
        await page.setViewportSize({ width, height: 900 });
        if (signedIn) {
          await openHomepageSignedInAs(page, account.email);
        }
        // Set after the stored session is loaded, which may carry a language cookie of its own.
        await context.addCookies([{ name: "NEXT_LOCALE", value: locale, url: baseURL }]);
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);

        const title = page.getByRole("heading", { level: 1 });
        await expect(title).toHaveCount(1);
        await expectInsideWidth(title, width, "the page title");
        await expectNothingSticksOut(page, "at the top");

        const language = languageButton(page);
        await expectInsideWidth(language, width, "the language button");
        const languagePanel = await openMenu(language);
        await expectInsideWidth(languagePanel, width, "the open language menu");
        await expectNothingSticksOut(page, "with the language menu open");
        await page.keyboard.press("Escape");
        await expect(languagePanel).toBeHidden();

        if (signedIn) {
          // The header links sit in a row that scrolls sideways, which the text check leaves out.
          // At the design width the row must not need to scroll.
          if (width === 1440) {
            for (const name of headerLinkNames) {
              await expect(navItem(header(page), name), `header link ${name}`).toBeInViewport({ ratio: 0.99 });
            }
          }

          const accountTrigger = accountButton(page, locale);
          await expectInsideWidth(accountTrigger, width, "the account button");
          const accountPanel = await openMenu(accountTrigger);
          await expectInsideWidth(accountPanel, width, "the open account menu");
          await page.keyboard.press("Escape");
          await expect(accountPanel).toBeHidden();

          const quickActions = quickActionsButton(page, locale);
          await expectInsideWidth(quickActions, width, "the floating button");
          await waitForHydration(quickActions);
          await quickActions.click();
          for (const name of [messages.shell.rules, messages.shell.writeKudos, messages.shell.closeQuickActions]) {
            await expectInsideWidth(navItem(page.locator("body"), name), width, `the floating action "${name}"`);
          }
          await expectNothingSticksOut(page, "with the floating menu open");
          await page.keyboard.press("Escape");
          await expect(quickActions).toBeVisible();
        } else {
          await expectInsideWidth(loginButton(page), width, "the sign-in button");
        }

        await jumpToBottom(page);
        await expectNothingSticksOut(page, "at the bottom");
        const copyright = footer(page).getByText(messages.login.copyright, { exact: true });
        await expectInsideWidth(copyright, width, "the copyright line");
      });
    }
  }
}
