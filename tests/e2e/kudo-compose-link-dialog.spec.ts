import { expect, test, type Locator, type Page } from "@playwright/test";

import viMessages from "../../messages/vi.json";
import { kudoBodySchema } from "../../src/features/kudos/rich-text/kudo-body-schema";
import {
  composeAccounts,
  removeKudos,
  seededSunner,
  storedKudos,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  chooseRecipient,
  clickWhenVisible,
  newMarker,
  openComposeModalAs,
  pickHashtags,
  sendAndExpectClosed,
  typeBody,
} from "./support/kudo-compose-form-steps";
import {
  bodyEditor,
  cancelButton,
  linkDialog,
  linkSaveButton,
  linkTextField,
  linkUrlField,
  toolbarButton,
  toolbarNames,
} from "./support/kudo-compose-locators";
import { storedBodyPartsOf } from "./support/kudo-compose-stored-body-parts";

// Screen OyDLDuSGEa (Addlink Box), rows A to D.2, opened by row C.5 of screen
// ihQ26W78P2. The title is the frame text (A-18). No test follows a link: the
// address below is on a reserved test domain and is only typed and read back.

test.describe.configure({ mode: "default" });

const linkText = "Synthetic e2e link text";
const safeAddress = "https://example.test/synthetic-e2e-link";
const validation = viMessages.validation;
const addressOfLength = (length: number) => `${safeAddress}/${"a".repeat(length - safeAddress.length - 1)}`;

let sender: SeededSunner;
let recipient: SeededSunner;
let marker = "";

async function openLinkDialog(page: Page, dialog: Locator): Promise<Locator> {
  await typeBody(page, dialog, `${marker} `);
  await clickWhenVisible(toolbarButton(dialog, toolbarNames.link));
  const link = linkDialog(page);
  await expect(link, "the link button opens the link dialog (KC-4, AL-1)").toBeVisible();
  return link;
}

test.describe("Thêm đường dẫn dialog", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
    recipient = await seededSunner(composeAccounts.recipient);
  });

  test.beforeEach(() => {
    marker = newMarker("link");
  });

  test.afterEach(async () => {
    await removeKudos(marker);
  });

  test("shows Text, Link, Hủy and Lưu, and Hủy closes it and changes nothing (AL-1, AL-5, A-18)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    const link = await openLinkDialog(page, dialog);
    await expect(linkTextField(link)).toBeVisible();
    await expect(linkUrlField(link)).toBeVisible();
    await expect(linkSaveButton(link)).toBeVisible();
    await linkTextField(link).fill(linkText);
    await linkUrlField(link).fill(safeAddress);

    await clickWhenVisible(cancelButton(link));

    await expect(link).toBeHidden();
    await expect(dialog, "the compose modal stays open").toBeVisible();
    await expect(bodyEditor(dialog)).toHaveText(marker);
    await expect(bodyEditor(dialog).locator("a")).toHaveCount(0);
  });

  test("Lưu with a valid https address inserts the link, and the sent body stores it (AL-4, KC-14)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    await chooseRecipient(page, dialog, recipient);
    await pickHashtags(page, dialog, ["Be Agile"]);
    const link = await openLinkDialog(page, dialog);
    await linkTextField(link).fill(linkText);
    await linkUrlField(link).fill(safeAddress);

    await clickWhenVisible(linkSaveButton(link));

    await expect(link).toBeHidden();
    const inserted = bodyEditor(dialog).locator("a");
    await expect(inserted).toHaveCount(1);
    await expect(inserted).toHaveText(linkText);
    await expect(inserted).toHaveAttribute("href", safeAddress);

    await sendAndExpectClosed(dialog);

    const stored = await storedKudos(marker);
    expect(stored, "one kudos was stored").toHaveLength(1);
    expect(kudoBodySchema.safeParse(stored[0].body_json).success, "the stored body passes kudoBodySchema").toBe(true);
    const parts = storedBodyPartsOf(stored[0].body_json);
    expect(parts.linkHrefs).toEqual([safeAddress]);
    expect(parts.textByMark).toEqual({ link: linkText });
  });

  test("an address that is not http or https is refused with a message and nothing is inserted (AL-3, AL-4, KC-14)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const link = await openLinkDialog(page, dialog);
    await linkTextField(link).fill(linkText);

    for (const address of ["javascript:alert(1)", "ftp://example.test/synthetic-e2e-file"]) {
      await linkUrlField(link).fill(address);
      await clickWhenVisible(linkSaveButton(link));

      await expect(link.getByText(validation.link_url_invalid), `${address} is refused`).toBeVisible();
      await expect(link).toBeVisible();
      await expect(linkUrlField(link)).toHaveAttribute("aria-invalid", "true");
    }

    await clickWhenVisible(cancelButton(link));
    await expect(bodyEditor(dialog).locator("a")).toHaveCount(0);
  });

  test("Text takes 1 to 100 characters and Link 5 to 2048, checked on blur and on Lưu (AL-2, AL-3, D-136)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const link = await openLinkDialog(page, dialog);

    await clickWhenVisible(linkSaveButton(link));
    await expect(link.getByText(validation.link_text_required)).toBeVisible();
    await expect(link.getByText(validation.link_url_required)).toBeVisible();

    await linkTextField(link).fill(linkText);
    await linkSaveButton(link).click();
    await expect(link.getByText(validation.link_text_required), "a text clears its message").toBeHidden();
    await expect(link.getByText(validation.link_url_required)).toBeVisible();
    await linkTextField(link).fill("   ");
    await linkSaveButton(link).click();
    await expect(link.getByText(validation.link_text_required), "spaces alone are no text").toBeVisible();

    await linkTextField(link).fill("t".repeat(101));
    await linkSaveButton(link).click();
    await expect(link.getByText(validation.link_text_too_long)).toBeVisible();

    await linkTextField(link).fill("t".repeat(100));
    await linkUrlField(link).fill("http");
    await linkTextField(link).focus();
    await expect(link.getByText(validation.link_url_too_short), "the address is checked on blur").toBeVisible();

    await linkUrlField(link).fill(addressOfLength(2049));
    await linkSaveButton(link).click();
    await expect(link.getByText(validation.link_url_too_long)).toBeVisible();
    await expect(link, "the dialog stays open while a field is invalid").toBeVisible();
    await expect(bodyEditor(dialog).locator("a")).toHaveCount(0);

    await linkUrlField(link).fill(addressOfLength(2048));
    await linkSaveButton(link).click();
    await expect(link, "a Text of 100 and a Link of 2048 characters are saved").toBeHidden();
    await expect(bodyEditor(dialog).locator("a")).toHaveText("t".repeat(100));
    await expect(bodyEditor(dialog).locator("a")).toHaveAttribute("href", addressOfLength(2048));
  });
});
