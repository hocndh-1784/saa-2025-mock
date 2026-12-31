import { expect, test } from "@playwright/test";

import {
  composeAccounts,
  hashtagNamesInDatabase,
  seededSunner,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  clickWhenVisible,
  closeHashtagList,
  openComposeModalAs,
  openHashtagList,
} from "./support/kudo-compose-form-steps";
import {
  addHashtagButton,
  frameText,
  hashtagList,
  hashtagOption,
  hashtagOptions,
  removeHashtagButton,
  removeHashtagButtons,
} from "./support/kudo-compose-locators";

// Screen ihQ26W78P2 (Viết Kudo), rows E, E.1 and E.2, and screen p9zO-c4a4x
// (Dropdown list hashtag), rows A to D. The list is the 13 names of the
// database, not the sample rows of the frame, and nobody can type a new one
// (A-15). "At least one" is part of the Gửi rule in kudo-compose-submit.spec.ts.

const firstFive = ["Toàn diện", "Giỏi chuyên môn", "Hiệu suất cao", "Truyền cảm hứng", "Aim High"];
const sixth = "Be Agile";

let sender: SeededSunner;

test.describe("Viết Kudo hashtags", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
  });

  test("+ Hashtag opens the list of the 13 names in the database (KC-6, A-15)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    await expect(dialog.getByText(frameText.limitOfFive).first()).toBeVisible();
    await expect(hashtagList(page)).toBeHidden();
    const namesInDatabase = await hashtagNamesInDatabase();
    expect(namesInDatabase).toHaveLength(13);

    await clickWhenVisible(addHashtagButton(dialog));

    await expect(hashtagList(page)).toBeVisible();
    await expect(hashtagOptions(page)).toHaveCount(13);
    const shown = (await hashtagOptions(page).allInnerTexts()).map((text) => text.replace(/^#/, "").trim());
    expect(shown).toEqual(namesInDatabase);
    await expect(hashtagOptions(page).and(page.locator('[aria-selected="true"]'))).toHaveCount(0);
    await expect(hashtagList(page).getByRole("textbox"), "the list takes no typed hashtag").toHaveCount(0);
  });

  test("a click selects a row and shows a chip, and the x of the chip removes it (KC-6)", async ({ page }) => {
    const [hashtag] = firstFive;
    const dialog = await openComposeModalAs(page, sender);
    await clickWhenVisible(addHashtagButton(dialog));
    const row = hashtagOption(page, hashtag);
    await expect(row).toHaveAttribute("aria-selected", "false");

    await row.click();

    await expect(removeHashtagButton(dialog, hashtag)).toBeVisible();
    await expect(removeHashtagButtons(dialog)).toHaveCount(1);
    await openHashtagList(page, dialog);
    await expect(row, "a chosen row shows as selected").toHaveAttribute("aria-selected", "true");

    await row.click();
    await expect(removeHashtagButtons(dialog), "a second click on the row takes the choice back").toHaveCount(0);
    await openHashtagList(page, dialog);
    await expect(row).toHaveAttribute("aria-selected", "false");

    await row.click();
    await expect(removeHashtagButton(dialog, hashtag)).toBeVisible();
    await closeHashtagList(page, dialog);
    await clickWhenVisible(removeHashtagButton(dialog, hashtag));

    await expect(removeHashtagButtons(dialog)).toHaveCount(0);
    await openHashtagList(page, dialog);
    await expect(hashtagOption(page, hashtag)).toHaveAttribute("aria-selected", "false");
  });

  // KC-6 says that a sixth cannot be chosen. A design may keep the list open
  // with rows that do not react, or hide or disable the add control at five.
  test("five hashtags at most: a sixth cannot be chosen, and one can again after a removal (KC-6)", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    await expect(addHashtagButton(dialog)).toBeVisible();
    for (const hashtag of firstFive) {
      await openHashtagList(page, dialog);
      await clickWhenVisible(hashtagOption(page, hashtag));
      await expect(removeHashtagButton(dialog, hashtag)).toBeVisible();
    }
    await expect(removeHashtagButtons(dialog)).toHaveCount(5);

    const add = addHashtagButton(dialog);
    const listCanBeShown = (await hashtagList(page).isVisible()) || ((await add.isVisible()) && (await add.isEnabled()));
    if (listCanBeShown) {
      await openHashtagList(page, dialog);
      const sixthRow = hashtagOption(page, sixth);
      await expect(sixthRow).toBeVisible();
      await sixthRow.click({ force: true });
      await expect(sixthRow, "an unselected row does not react at five").not.toHaveAttribute("aria-selected", "true");
    }
    await expect(removeHashtagButton(dialog, sixth)).toHaveCount(0);
    await expect(removeHashtagButtons(dialog)).toHaveCount(5);

    await closeHashtagList(page, dialog);
    await clickWhenVisible(removeHashtagButton(dialog, firstFive[0]));

    await expect(removeHashtagButtons(dialog)).toHaveCount(4);
    await openHashtagList(page, dialog);
    await clickWhenVisible(hashtagOption(page, sixth));
    await expect(removeHashtagButton(dialog, sixth), "below five a row can be chosen again").toBeVisible();
  });
});
