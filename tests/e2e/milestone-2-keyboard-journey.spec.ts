import { expect, test } from "@playwright/test";

import { seededHashtags } from "../fixtures/synthetic-kudos-states";
import { expectOutlineRing, shiftTabTo } from "./support/keyboard-walk";
import { composeAccounts, removeKudos, seededSunner, storedKudos } from "./support/kudo-compose-database";
import { expectRecipientShown, newMarker } from "./support/kudo-compose-form-steps";
import * as compose from "./support/kudo-compose-locators";
import { storedBodyPartsOf } from "./support/kudo-compose-stored-body-parts";
import { composePill, feedCards, filterChoice, hashtagFilter } from "./support/kudos-board-locators";
import { boardViewport, openBoardAs } from "./support/kudos-board-steps";
import { journeyLink } from "./support/milestone-2-journey-steps";
import { closeRulesButton, rulesDialog, rulesTitle } from "./support/rules-panel-locators";
import {
  expectFocusRing,
  navItem,
  panelOf,
  quickActionsButton,
  tabTo,
  waitForHydration,
} from "./support/shell-locators";

// Milestone 2 gate, the keyboard pass of the Phase 17 plan (CM-8). After the
// sign-in the mouse is never used. The secret box has its own keyboard test in
// secret-box.spec.ts.

const hashtag = seededHashtags[7];
let marker = "";

test.use({ viewport: boardViewport });

test.beforeEach(() => {
  marker = newMarker("milestone 2 keyboard");
});

test.afterEach(async () => {
  await removeKudos(marker);
});

test("a kudos with a link is written, sent and filtered with the keyboard alone (CM-8, KC-10, KB-10)", {
  tag: "@phase-17",
}, async ({ page }) => {
  test.setTimeout(90_000);
  const sender = await seededSunner(composeAccounts.sender);
  const recipient = await seededSunner(composeAccounts.recipient);
  const dialog = compose.composeDialog(page);
  await openBoardAs(page, sender.email);

  await test.step("the pill opens the form", async () => {
    const pill = composePill(page);
    await waitForHydration(pill);
    await tabTo(page, pill, 14);
    await expectFocusRing(pill);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
  });

  await test.step("choose the recipient and write the body", async () => {
    await tabTo(page, compose.recipientField(dialog), 2);
    await page.keyboard.type(recipient.fullName);
    await expect(compose.sunnerOption(page, recipient.fullName)).toBeVisible();
    await expect(page.getByRole("option"), "the full name finds one person").toHaveCount(1);
    await page.keyboard.press("Enter");
    await expectRecipientShown(dialog, recipient.fullName);

    await tabTo(page, compose.bodyEditor(dialog), 10);
    await page.keyboard.type(`${marker} `);
  });

  await test.step("add a link, and the focus returns to the body", async () => {
    await shiftTabTo(page, compose.toolbarButton(dialog, compose.toolbarNames.link), 3);
    await page.keyboard.press("Enter");
    const link = compose.linkDialog(page);
    await expect(compose.linkTextField(link)).toBeFocused();
    await page.keyboard.type(journeyLink.text);
    await tabTo(page, compose.linkUrlField(link), 1);
    await page.keyboard.type(journeyLink.address);
    await page.keyboard.press("Enter");
    await expect(link).toBeHidden();
    await expect(compose.bodyEditor(dialog)).toBeFocused();
    await expect(compose.bodyEditor(dialog)).toContainText(journeyLink.text);
  });

  await test.step("choose a hashtag, and Escape closes the list but not the form", async () => {
    await tabTo(page, compose.addHashtagButton(dialog), 3);
    await expectOutlineRing(compose.addHashtagButton(dialog));
    await page.keyboard.press("Enter");
    await tabTo(page, compose.hashtagOption(page, hashtag.name), seededHashtags.length);
    await page.keyboard.press("Enter");
    await expect(compose.removeHashtagButton(dialog, hashtag.name)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(compose.hashtagList(page)).toBeHidden();
    await expect(dialog).toBeVisible();
  });

  await test.step("send once, and the focus returns to the pill", async () => {
    const send = compose.sendButton(dialog);
    await expect(send).toBeEnabled();
    // The closed list held the focus, so Tab may start again at the first field.
    await tabTo(page, send, 20);
    await expectOutlineRing(send);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(composePill(page)).toBeFocused();

    const stored = await storedKudos(marker);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ sender_id: sender.id, receiver_id: recipient.id, hashtag_ids: [hashtag.id] });
    expect(storedBodyPartsOf(stored[0].body_json).linkHrefs).toEqual([journeyLink.address]);
  });

  await test.step("filter by that hashtag, and the focus returns to the filter", async () => {
    const filter = hashtagFilter(page);
    await tabTo(page, filter, 3);
    await expectFocusRing(filter);
    await page.keyboard.press("Enter");
    await expect(filter).toHaveAttribute("aria-expanded", "true");
    await tabTo(page, filterChoice(await panelOf(filter), hashtag.name), seededHashtags.length);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL((url) => url.searchParams.get("hashtag") === String(hashtag.id));
    await expect(filter).toContainText(hashtag.name);
    await expect(filter).toBeFocused();
    await expect(feedCards(page).filter({ hasText: marker })).toHaveCount(1);
  });

  await test.step("the floating button leads to the rules and from there to the form", async () => {
    // Dozens of stops lie between the filter and this button, so the focus is set and not walked.
    await quickActionsButton(page).focus();
    await page.keyboard.press("Enter");
    await shiftTabTo(page, navItem(page.locator("body"), rulesTitle), 3);
    await page.keyboard.press("Enter");
    const rules = rulesDialog(page);
    await expect(rules).toBeVisible();
    await tabTo(page, closeRulesButton(rules), 4);
    await expectFocusRing(closeRulesButton(rules));
    await tabTo(page, rules.getByRole("button", { name: compose.writeKudosName, exact: true }), 1);
    await page.keyboard.press("Enter");

    await expect(dialog).toBeVisible();
    await expect(rules).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(navItem(page.locator("body"), rulesTitle), "the focus is back where the panel was opened").toBeFocused();
  });
});
