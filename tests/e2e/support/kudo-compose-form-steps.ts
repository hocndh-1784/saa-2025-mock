import { expect, type Locator, type Page } from "@playwright/test";

import type { SeededSunner } from "./kudo-compose-database";
import {
  addHashtagButton,
  bodyEditor,
  composeDialog,
  composeTitle,
  hashtagList,
  hashtagOption,
  imageFileInput,
  recipientField,
  removeHashtagButton,
  sendButton,
  sunnerOption,
  syntheticMarkerPrefix,
  thumbnails,
  writeKudosName,
} from "./kudo-compose-locators";
import type { GeneratedFile } from "./kudo-compose-png";
import { openHomepageSignedInAs } from "./reuse-signed-in-session";
import { navItem, quickActionsButton, waitForHydration } from "./shell-locators";

/** A text no other test and no seed row carries, safe inside a LIKE pattern. */
export function newMarker(topic: string): string {
  const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${syntheticMarkerPrefix} ${topic} ${unique}`;
}

/** A click that fails on an assertion within the expect timeout when its target is missing. */
export async function clickWhenVisible(target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  await target.click();
}

/** Opens the modal with the floating button of the page that is open. */
export async function openComposeModal(page: Page): Promise<Locator> {
  const writeKudos = navItem(page.locator("body"), writeKudosName);
  // After an earlier open the floating menu may still be unfolded.
  if (!(await writeKudos.isVisible())) {
    const floatingButton = quickActionsButton(page);
    await waitForHydration(floatingButton);
    await floatingButton.click();
  }
  await clickWhenVisible(writeKudos);
  const dialog = composeDialog(page);
  await expect(dialog, "the compose modal opens (KC-1)").toBeVisible();
  return dialog;
}

export async function openComposeModalAs(page: Page, account: SeededSunner): Promise<Locator> {
  await openHomepageSignedInAs(page, account.email);
  return openComposeModal(page);
}

/**
 * Test-side contract: a chosen Sunner shows as the value of the recipient
 * field or as a name in the modal outside the result list (a chip).
 */
export async function expectRecipientShown(dialog: Locator, fullName: string): Promise<void> {
  const field = recipientField(dialog);
  const outsideResults = dialog.locator(':not([role="option"], [role="option"] *)');
  const isShown = async () => {
    const value =
      (await field.count()) === 1
        ? await field.evaluate((element) => (element instanceof HTMLInputElement ? element.value : ""))
        : "";
    return value === fullName || (await dialog.getByText(fullName, { exact: true }).and(outsideResults).count()) > 0;
  };
  await expect.poll(isShown, `${fullName} shows as the chosen recipient`).toBe(true);
}

export async function chooseRecipient(page: Page, dialog: Locator, sunner: SeededSunner): Promise<void> {
  const field = recipientField(dialog);
  await expect(field).toBeVisible();
  await field.fill(sunner.fullName);
  await clickWhenVisible(sunnerOption(page, sunner.fullName));
  await expectRecipientShown(dialog, sunner.fullName);
}

/** Puts the caret in the body and types, as a person would. */
export async function typeBody(page: Page, dialog: Locator, text: string): Promise<void> {
  const editor = bodyEditor(dialog);
  await clickWhenVisible(editor);
  await page.keyboard.type(text);
  await expect(editor).toContainText(text);
}

/** Test-side contract: a click outside the hashtag list closes it. */
export async function closeHashtagList(page: Page, dialog: Locator): Promise<void> {
  if (await hashtagList(page).isVisible()) {
    await dialog.getByText(composeTitle, { exact: true }).first().click();
  }
  await expect(hashtagList(page)).toBeHidden();
}

/** Shows the hashtag list, whether the design keeps it open after a choice or closes it. */
export async function openHashtagList(page: Page, dialog: Locator): Promise<void> {
  if (!(await hashtagList(page).isVisible())) {
    await clickWhenVisible(addHashtagButton(dialog));
  }
  await expect(hashtagList(page)).toBeVisible();
}

export async function pickHashtags(page: Page, dialog: Locator, hashtags: readonly string[]): Promise<void> {
  for (const hashtag of hashtags) {
    await openHashtagList(page, dialog);
    await clickWhenVisible(hashtagOption(page, hashtag));
    await expect(removeHashtagButton(dialog, hashtag)).toBeVisible();
  }
  await closeHashtagList(page, dialog);
}

export type RequiredFields = { recipient: SeededSunner; bodyText: string; hashtags: readonly string[] };

export async function fillRequiredFields(page: Page, dialog: Locator, fields: RequiredFields): Promise<void> {
  await chooseRecipient(page, dialog, fields.recipient);
  await typeBody(page, dialog, fields.bodyText);
  await pickHashtags(page, dialog, fields.hashtags);
}

export async function sendAndExpectClosed(dialog: Locator): Promise<void> {
  const send = sendButton(dialog);
  await expect(send).toBeEnabled();
  await send.click();
  await expect(dialog, "the modal closes after a successful send (KC-10)").toBeHidden();
}

/** Attaches one generated file and waits until the form shows the expected number of thumbnails. */
export async function attachImage(dialog: Locator, file: GeneratedFile, thumbnailsAfter: number): Promise<void> {
  const picker = imageFileInput(dialog);
  await expect(picker, "the modal holds one file picker").toHaveCount(1);
  await picker.setInputFiles(file);
  await expect(thumbnails(dialog)).toHaveCount(thumbnailsAfter);
}

/** True once the browser has decoded the picture, wherever the thumbnail is served from. */
export function isDecoded(image: Locator): Promise<boolean> {
  return image.evaluate((element) => element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0);
}
