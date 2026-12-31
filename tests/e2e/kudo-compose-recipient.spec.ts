import { expect, test } from "@playwright/test";

import viMessages from "../../messages/vi.json";
import {
  composeAccounts,
  seededSunner,
  seededSunners,
  withoutDiacritics,
  type SeededSunner,
} from "./support/kudo-compose-database";
import { clickWhenVisible, expectRecipientShown, openComposeModalAs } from "./support/kudo-compose-form-steps";
import { avatarImages, frameText, recipientField, sunnerOption } from "./support/kudo-compose-locators";

// Screen ihQ26W78P2 (Viết Kudo), rows B, B.1 and B.2. The result list has no
// design data (frame QIMJNgFb8K), so the tests ask for options by name only.
// Each seeded name ends in the two digits of its account, which makes a term
// that matches exactly one person.

let sender: SeededSunner;
let recipient: SeededSunner;

test.describe("Viết Kudo recipient search", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
    recipient = await seededSunner(composeAccounts.recipient);
  });

  test("typing lists matching Sunners, and a choice fills the field with name and avatar (KC-2)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const field = recipientField(dialog);
    await expect(field).toBeVisible();
    await expect(field).toHaveAttribute("placeholder", frameText.recipientPlaceholder);
    await expect(avatarImages(dialog)).toHaveCount(0);
    await expect(page.getByRole("option")).toHaveCount(0);

    await field.pressSequentially("3");
    await expect(page.getByRole("option").first(), "one character is enough to search").toBeVisible();
    await field.pressSequentially(String(composeAccounts.recipient).slice(1));

    await expect(page.getByRole("option")).toHaveCount(1);
    await expect(sunnerOption(page, recipient.fullName)).toBeVisible();

    await sunnerOption(page, recipient.fullName).click();

    await expect(page.getByRole("option")).toHaveCount(0);
    await expectRecipientShown(dialog, recipient.fullName);
    const avatarFile = recipient.avatarPath.split("/").pop() ?? "";
    await expect(avatarImages(dialog)).toHaveCount(1);
    await expect(avatarImages(dialog)).toHaveAttribute("src", new RegExp(avatarFile.replace(".", "\\.")));
  });

  test("the search ignores case and diacritics (KC-2)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    const field = recipientField(dialog);
    await expect(field).toBeVisible();
    const accented = (await seededSunners()).find(
      (sunner) => sunner.id !== sender.id && withoutDiacritics(sunner.fullName) !== sunner.fullName.toLowerCase(),
    );
    expect(accented, "the seed holds a name with diacritics").toBeDefined();
    const fullName = accented?.fullName ?? "";

    await field.fill(withoutDiacritics(fullName).toUpperCase());

    await expect(sunnerOption(page, fullName)).toBeVisible();
    await expect(page.getByRole("option")).toHaveCount(1);
  });

  // The rule itself is held by send_kudo and by the search function in the
  // database tests. This test covers the list the screen shows.
  test("the signed-in sender is not offered as a recipient (KC-2, A-17)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    const field = recipientField(dialog);
    await expect(field).toBeVisible();
    await field.fill(recipient.fullName);
    await expect(sunnerOption(page, recipient.fullName), "the search answers for another person").toBeVisible();

    await field.fill(sender.fullName);

    await expect(sunnerOption(page, recipient.fullName)).toHaveCount(0);
    await expect(sunnerOption(page, sender.fullName)).toHaveCount(0);
    await expect(field).toHaveValue(sender.fullName);
  });

  test("a recipient field that was touched and left empty shows its error (KC-3, OQ-04 default, A-13 text)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const field = recipientField(dialog);
    await expect(field).toBeVisible();
    await expect(field).not.toHaveAttribute("aria-invalid", "true");
    await expect(dialog.getByText(viMessages.validation.recipient_required)).toBeHidden();

    await clickWhenVisible(field);
    await page.keyboard.press("Tab");

    await expect(dialog.getByText(viMessages.validation.recipient_required)).toBeVisible();
    await expect(field).toHaveAttribute("aria-invalid", "true");
  });
});
