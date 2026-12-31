import { expect, test } from "@playwright/test";

import viMessages from "../../messages/vi.json";
import {
  composeAccounts,
  removeKudos,
  seededSunner,
  storedKudoIds,
  storedKudos,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  chooseRecipient,
  clickWhenVisible,
  expectRecipientShown,
  fillRequiredFields,
  newMarker,
  openComposeModalAs,
  pickHashtags,
  sendAndExpectClosed,
  typeBody,
} from "./support/kudo-compose-form-steps";
import {
  bodyEditor,
  cancelButton,
  frameText,
  removeHashtagButton,
  sendButton,
  titleField,
} from "./support/kudo-compose-locators";
import { failSendRequests, holdSendRequests } from "./support/kudo-compose-server-action-requests";

// Screen ihQ26W78P2 (Viết Kudo), rows H, H.1 and H.2, and the "Danh hiệu"
// field that the frame shows without a spec row.

test.describe.configure({ mode: "default" });

const hashtags = ["Wasshoi"];

let sender: SeededSunner;
let recipient: SeededSunner;
let marker = "";

test.describe("Viết Kudo Gửi button", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
    recipient = await seededSunner(composeAccounts.recipient);
  });

  test.beforeEach(() => {
    marker = newMarker("submit");
  });

  test.afterEach(async () => {
    await removeKudos(marker);
  });

  test("Gửi is disabled until recipient, body and one hashtag are present (KC-9, OQ-04 default)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    const send = sendButton(dialog);
    await expect(send).toBeVisible();
    await expect(send).toBeDisabled();

    await typeBody(page, dialog, marker);
    await expect(send, "a body alone is not enough").toBeDisabled();
    await pickHashtags(page, dialog, hashtags);
    await expect(send, "body and hashtag without a recipient are not enough").toBeDisabled();
    await chooseRecipient(page, dialog, recipient);
    await expect(send, "recipient, body and one hashtag enable the button").toBeEnabled();

    await bodyEditor(dialog).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await expect(bodyEditor(dialog)).toHaveText("");
    await expect(send, "recipient and hashtag without a body are not enough").toBeDisabled();
    await typeBody(page, dialog, marker);
    await expect(send).toBeEnabled();

    await clickWhenVisible(removeHashtagButton(dialog, hashtags[0]));
    await expect(send, "recipient and body without a hashtag are not enough").toBeDisabled();
    await expect(cancelButton(dialog)).toBeEnabled();
  });

  // This is the guard of the screen only. The server has no protection against
  // a repeated request: a second call of the action stores a second kudos (D-156 item 1).
  // Next sends one action at a time, so a second action of a faulty screen waits
  // in the page while the first is held. The counts are read after the page settles.
  test("while the request runs Gửi is disabled or busy and a second click is tried; once the page settles one request was sent and one row stored (KC-10)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
    const held = await holdSendRequests(page, marker);
    const send = sendButton(dialog);
    await expect(send).toBeEnabled();

    await send.click();

    await expect.poll(() => held.count(), "the send request left the page").toBe(1);
    await expect
      .poll(
        async () => (await send.isDisabled()) || (await send.getAttribute("aria-busy")) === "true",
        "Gửi is disabled or busy while the request runs",
      )
      .toBe(true);
    await send.click({ force: true });
    await expect(dialog, "the modal stays open until the answer arrives").toBeVisible();
    expect(await storedKudoIds(marker), "nothing is stored while the request is held").toEqual([]);

    held.release();

    await expect(dialog).toBeHidden();
    await page.waitForLoadState("networkidle");
    expect(held.count(), "exactly one send request left the page").toBe(1);
    expect(await storedKudoIds(marker), "exactly one kudos was stored").toHaveLength(1);
    // `networkidle` can already hold here, so a queued second send may still be on its way. The table is read
    // again and again to give it the time to land (D-186).
    const storedCounts: number[] = [];
    await expect
      .poll(async () => storedCounts.push((await storedKudoIds(marker)).length), { intervals: [250], timeout: 15_000 })
      .toBeGreaterThanOrEqual(10);
    expect(storedCounts, "one row at every read, no second one later").toEqual(storedCounts.map(() => 1));
    expect(held.count(), "still one send request after the last read").toBe(1);
  });

  test("when the request fails the modal stays open with its content and a message, and Gửi works again (KC-13, A-13 text)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
    const failing = await failSendRequests(page, marker);
    const send = sendButton(dialog);
    await expect(send).toBeEnabled();

    await send.click();

    await expect(dialog.getByText(viMessages.errors.unexpected)).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(failing.count()).toBe(1);
    await expectRecipientShown(dialog, recipient.fullName);
    await expect(bodyEditor(dialog)).toContainText(marker);
    await expect(removeHashtagButton(dialog, hashtags[0])).toBeVisible();
    expect(await storedKudoIds(marker), "nothing was stored by the failed request").toEqual([]);
    await expect(send).toBeEnabled();

    await failing.stop();
    await send.click();

    await expect(dialog).toBeHidden();
    expect(await storedKudoIds(marker), "the second attempt stored one kudos").toHaveLength(1);
  });

  test("Danh hiệu is optional, shows its helper text and stops at 100 characters (KC-15, OQ-05 default, provisional)", async ({
    page,
  }) => {
    const hundred = "Synthetic e2e title ".padEnd(100, "t");
    const dialog = await openComposeModalAs(page, sender);
    const title = titleField(dialog);
    await expect(title).toBeVisible();
    for (const line of frameText.titleHelpLines) {
      await expect(dialog.getByText(line)).toBeVisible();
    }
    await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
    await expect(sendButton(dialog), "an empty Danh hiệu does not block Gửi").toBeEnabled();

    await title.click();
    await page.keyboard.type(`${hundred}x`);

    await expect(title, "the field takes no 101st character").toHaveValue(hundred);
    await sendAndExpectClosed(dialog);
    const stored = await storedKudos(marker);
    expect(stored, "one kudos was stored").toHaveLength(1);
    expect(stored[0].title).toBe(hundred);
  });
});
