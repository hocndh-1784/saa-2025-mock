import { expect, test, type Page } from "@playwright/test";

import { syntheticAccounts, userA } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededAccountNumbers, seededHashtags } from "../fixtures/synthetic-kudos-states";
import { composeAccounts, seededSunner } from "../e2e/support/kudo-compose-database";
import { boardPath, departmentFilter, feedCards, hashtagFilter } from "../e2e/support/kudos-board-locators";
import { departmentOfProfile, seededBodyMarker } from "../e2e/support/kudos-board-seed-facts";
import { filterSearch, revealFeedCard } from "../e2e/support/kudos-board-steps";
import { clickHydrated } from "../e2e/support/milestone-journey-steps";
import { profilePath } from "../e2e/support/profile-page-locators";
import { openHomepageSignedInAs } from "../e2e/support/reuse-signed-in-session";
import { resetOwnBoxes } from "../e2e/support/secret-box-locators";
import { main, navItem, openMenu, quickActionsButton } from "../e2e/support/shell-locators";
import {
  chooseLocale,
  messagesOf,
  openInLocale,
  prepare,
  take,
  takeInTallWindow,
  takeWholePage,
  variants,
} from "./support/take-screenshot";
import { expectPictureShown } from "./support/wait-for-pictures";

// Pictures for the visual review of Phase 17. No kudos is sent. Two secret
// boxes of account 5 are opened per variant and put back afterwards.

const withImages = seededKudos.longBodyOne;
const boxOwner = syntheticAccounts[seededAccountNumbers.singleBoxOwner - 1];
// A department that no seeded profile belongs to.
const emptyDepartment = "DEPT-50";
const dialogNamed = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

test.afterAll(async () => {
  await resetOwnBoxes(1);
});

for (const variant of variants) {
  const { width, locale } = variant;
  const messages = messagesOf[locale];
  const button = (page: Page, name: string) => main(page).getByRole("button", { name, exact: true });

  test.describe(`${width}px ${locale}`, () => {
    const signIn = async (page: Page, email: string, baseURL?: string) => {
      await prepare(page, variant);
      await openHomepageSignedInAs(page, email);
      await chooseLocale(page.context(), variant, baseURL);
    };

    test("board, filters, empty board and image viewer", async ({ page, baseURL }) => {
      await signIn(page, userA.email, baseURL);
      await openInLocale(page, boardPath, variant);
      await expect(feedCards(page).first()).toBeVisible();
      await takeWholePage(page, variant, "board");
      for (const [name, trigger] of [
        ["board-filter-hashtag", hashtagFilter(page)],
        ["board-filter-department", departmentFilter(page)],
      ] as const) {
        await trigger.scrollIntoViewIfNeeded();
        const panel = await openMenu(trigger);
        await take(page, variant, name);
        await page.keyboard.press("Escape");
        await expect(panel).toBeHidden();
      }

      await openInLocale(page, `${boardPath}${filterSearch({ departmentCode: emptyDepartment })}`, variant);
      await expect(main(page).getByText(messages.kudos.noKudos, { exact: true }).first()).toBeVisible();
      await takeWholePage(page, variant, "board-empty");

      const search = filterSearch({
        hashtagId: withImages.hashtagIds[0],
        departmentCode: departmentOfProfile(withImages.receiver),
      });
      await openInLocale(page, `${boardPath}${search}`, variant);
      const card = await revealFeedCard(page, seededBodyMarker(withImages.id));
      await clickHydrated(card.getByRole("button", { name: `${messages.kudos.card.attachment} 1`, exact: true }));
      await expect(page.getByRole("dialog").getByRole("img")).toBeVisible();
      await expectPictureShown(page.getByRole("dialog").getByRole("img"));
      await take(page, variant, "board-image-viewer");
    });

    test("compose form, its lists and the link dialog", async ({ page, baseURL }) => {
      const recipient = await seededSunner(composeAccounts.recipient);
      await signIn(page, userA.email, baseURL);
      await openInLocale(page, boardPath, variant);
      await clickHydrated(button(page, messages.kudos.composePill));
      const form = dialogNamed(page, messages.compose.title);
      await expect(form).toBeVisible();
      await take(page, variant, "compose-empty");

      await form.getByRole("combobox").fill(recipient.fullName);
      const option = page.getByRole("option", { name: recipient.fullName });
      await expect(option).toBeVisible();
      await take(page, variant, "compose-recipient-list");
      await option.click();

      await form.locator('[contenteditable="true"]').click();
      await page.keyboard.type("Synthetic screenshot text");
      await form.getByRole("button", { name: messages.compose.link, exact: true }).click();
      const link = dialogNamed(page, messages.compose.linkTitle);
      await expect(link).toBeVisible();
      await take(page, variant, "link-dialog");
      await link.getByRole("button", { name: messages.compose.linkSave, exact: true }).click();
      await expect(link.getByText(messages.validation.link_url_required, { exact: true })).toBeVisible();
      await take(page, variant, "link-dialog-errors");
      await page.keyboard.press("Escape");
      await expect(link).toBeHidden();

      const addHashtag = form.getByRole("button", { name: messages.compose.addHashtag, exact: true });
      await addHashtag.click();
      const list = page.getByRole("listbox", { name: messages.compose.hashtagList, exact: true });
      await list.getByRole("option", { name: seededHashtags[7].name }).click();
      await list.scrollIntoViewIfNeeded();
      const lastHashtag = list.getByRole("option").last();
      await lastHashtag.scrollIntoViewIfNeeded();
      await expect(lastHashtag, "the end of the list can be reached").toBeInViewport({ ratio: 0.9 });
      await take(page, variant, "compose-hashtag-list");
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();

      await form.getByRole("checkbox", { name: messages.compose.anonymous }).check();
      await expect(form.getByRole("textbox", { name: messages.compose.nickname })).toBeVisible();
      await takeInTallWindow(page, variant, "compose-filled-anonymous");

      // Back in a window of normal height. A trial click checks that nothing covers the button and presses nothing.
      for (const name of [messages.compose.cancel, messages.compose.send]) {
        const action = form.getByRole("button", { name, exact: true });
        await action.scrollIntoViewIfNeeded();
        await expect(action, "the end of the form can be reached").toBeInViewport({ ratio: 0.9 });
        await action.click({ trial: true });
      }
      await take(page, variant, "compose-actions");
    });

    test("rules panel", async ({ page, baseURL }) => {
      await signIn(page, userA.email, baseURL);
      await openInLocale(page, boardPath, variant);
      await clickHydrated(quickActionsButton(page, locale));
      await navItem(page.locator("body"), messages.shell.rules).click();
      await expect(dialogNamed(page, messages.rules.title)).toBeVisible();
      await take(page, variant, "rules");
      await takeInTallWindow(page, variant, "rules-all-text");
    });

    test("profile", async ({ page, baseURL }) => {
      await signIn(page, userA.email, baseURL);
      await openInLocale(page, profilePath, variant);
      await expect(main(page).getByRole("article").first()).toBeVisible();
      await takeWholePage(page, variant, "profile");
    });

    test("secret box before, after one opening and with none left", async ({ page, baseURL }) => {
      await resetOwnBoxes(2);
      await signIn(page, boxOwner.email, baseURL);
      await openInLocale(page, boardPath, variant);
      await clickHydrated(button(page, messages.kudosSidebar.stats.openGift));
      const dialog = page.getByRole("dialog");
      const box = dialog.getByRole("button", { name: messages.secretBox.box, exact: true });
      await expect(dialog.getByRole("heading", { name: messages.secretBox.titleBefore, exact: true })).toBeVisible();
      await expectPictureShown(box.locator("img"));
      await take(page, variant, "secret-box-before");
      await box.click();
      await expect(dialog.getByRole("heading", { name: messages.secretBox.titleAfter, exact: true })).toBeVisible();
      await expect(dialog.getByText(messages.secretBox.instructionAfter, { exact: true })).toBeVisible();
      await expectPictureShown(box.locator("img"));
      await expectPictureShown(dialog.getByRole("img"));
      await take(page, variant, "secret-box-after");
      await box.click();
      await expect(box).toBeDisabled();
      await expect(dialog.getByText(messages.secretBox.instructionAfter, { exact: true })).toHaveCount(0);
      await expectPictureShown(box.locator("img"));
      await expectPictureShown(dialog.getByRole("img"));
      await take(page, variant, "secret-box-none-left");
    });
  });
}
