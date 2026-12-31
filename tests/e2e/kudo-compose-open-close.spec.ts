import { expect, test, type Locator } from "@playwright/test";

import {
  composeAccounts,
  removeKudos,
  seededSunner,
  storedKudoIds,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  clickWhenVisible,
  fillRequiredFields,
  newMarker,
  openComposeModal,
  openComposeModalAs,
  typeBody,
} from "./support/kudo-compose-form-steps";
import {
  anonymousCheckbox,
  bodyEditor,
  cancelButton,
  composeTitle,
  dimmingOverPage,
  isModal,
  recipientField,
  removeHashtagButtons,
  sendButton,
  thumbnails,
  titleField,
} from "./support/kudo-compose-locators";
import { watchSendRequests } from "./support/kudo-compose-server-action-requests";
import { homepageUrl } from "./support/sign-in-as";

// Screen ihQ26W78P2 (Viết Kudo), rows A, H and H.1. Opening from the board
// pill is in kudo-compose-after-send.spec.ts; opening from the rules modal
// belongs to the phase that builds that modal.

const hashtag = "Toàn diện";

let sender: SeededSunner;
let recipient: SeededSunner;
let marker = "";

async function expectEmptyForm(dialog: Locator): Promise<void> {
  await expect(recipientField(dialog)).toHaveValue("");
  await expect(titleField(dialog)).toHaveValue("");
  await expect(bodyEditor(dialog)).toHaveText("");
  await expect(removeHashtagButtons(dialog)).toHaveCount(0);
  await expect(thumbnails(dialog)).toHaveCount(0);
  await expect(anonymousCheckbox(dialog)).not.toBeChecked();
  await expect(sendButton(dialog)).toBeDisabled();
}

test.describe("Viết Kudo modal: opening and closing", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
    recipient = await seededSunner(composeAccounts.recipient);
  });

  test.beforeEach(() => {
    marker = newMarker("open close");
  });

  test.afterEach(async () => {
    await removeKudos(marker);
  });

  test("the floating button opens the modal with its title over a dimmed page (KC-1)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);

    await expect(dialog.getByText(composeTitle, { exact: true }).first()).toBeVisible();
    expect(await isModal(dialog), "the modal is announced as modal").toBe(true);
    await expect.poll(() => dimmingOverPage(page), "the page behind is dimmed").toBeGreaterThan(0);
    expect(await dimmingOverPage(page), "the page behind is dimmed, not hidden").toBeLessThan(1);
    await expect(page).toHaveURL(homepageUrl);
    await expectEmptyForm(dialog);
  });

  test("Hủy closes the modal, sends nothing, and the next open shows an empty form (KC-12)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    const sendRequests = watchSendRequests(page, marker);
    await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags: [hashtag] });
    await expect(titleField(dialog)).toBeVisible();
    await titleField(dialog).fill("Synthetic e2e title that is dropped");
    await expect(sendButton(dialog)).toBeEnabled();

    await clickWhenVisible(cancelButton(dialog));

    await expect(dialog).toBeHidden();
    expect(sendRequests(), "no send request left the page").toBe(0);
    expect(await storedKudoIds(marker), "no kudos was stored").toEqual([]);

    const reopened = await openComposeModal(page);
    await expectEmptyForm(reopened);
    await expect(reopened.getByText(recipient.fullName, { exact: true })).toHaveCount(0);
  });

  // No criterion states the two keyboard rules below. They are a choice of
  // the tests; the nearest criteria are KC-12 and CM-8.
  test("test-side contract: Escape closes the modal without sending (nearest criteria KC-12, CM-8)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const sendRequests = watchSendRequests(page, marker);
    await typeBody(page, dialog, marker);

    await page.keyboard.press("Escape");

    await expect(dialog).toBeHidden();
    expect(sendRequests(), "no send request left the page").toBe(0);
    expect(await storedKudoIds(marker), "no kudos was stored").toEqual([]);
  });

  test("test-side contract: Tab and Shift+Tab keep the focus inside the modal (nearest criterion CM-8)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const focusIsInside = () => dialog.evaluate((element) => element.contains(document.activeElement));

    await expect.poll(focusIsInside, "the focus moves into the modal when it opens").toBe(true);
    for (let stop = 1; stop <= 16; stop += 1) {
      await page.keyboard.press("Tab");
      expect(await focusIsInside(), `the focus is inside the modal after Tab number ${stop}`).toBe(true);
    }
    for (let stop = 1; stop <= 3; stop += 1) {
      await page.keyboard.press("Shift+Tab");
      expect(await focusIsInside(), `the focus is inside the modal after Shift+Tab number ${stop}`).toBe(true);
    }
    await expect(dialog).toBeVisible();
  });
});
