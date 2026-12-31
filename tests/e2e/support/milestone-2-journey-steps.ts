import { expect, type Page } from "@playwright/test";

import { seededHashtags } from "../../fixtures/synthetic-kudos-states";
import { storedImageSize, storedKudos, type SeededSunner } from "./kudo-compose-database";
import * as form from "./kudo-compose-form-steps";
import * as compose from "./kudo-compose-locators";
import { smallPng } from "./kudo-compose-png";
import { storedBodyPartsOf } from "./kudo-compose-stored-body-parts";
import { composePill } from "./kudos-board-locators";
import { clickHydrated } from "./milestone-journey-steps";
import { openRulesPanel } from "./rules-panel-locators";

export const journeyLink = {
  text: "Synthetic e2e journey link",
  address: "https://example.test/synthetic-e2e-journey",
} as const;

const picture = smallPng(1);

/** Sends one kudos with a link and an image from the pill of the board, checks what was stored, and returns its id. */
export async function sendKudoWithLinkAndImage(
  page: Page,
  { sender, recipient, marker }: { sender: SeededSunner; recipient: SeededSunner; marker: string },
): Promise<string> {
  await clickHydrated(composePill(page));
  const dialog = compose.composeDialog(page);
  await form.chooseRecipient(page, dialog, recipient);
  await form.pickHashtags(page, dialog, ["Wasshoi"]);
  await form.attachImage(dialog, picture, 1);
  await form.typeBody(page, dialog, `${marker} `);
  await compose.toolbarButton(dialog, compose.toolbarNames.link).click();
  const link = compose.linkDialog(page);
  await compose.linkTextField(link).fill(journeyLink.text);
  await compose.linkUrlField(link).fill(journeyLink.address);
  await compose.linkSaveButton(link).click();
  await expect(link).toBeHidden();

  await form.sendAndExpectClosed(dialog);

  const stored = await storedKudos(marker);
  expect(stored, "one kudos was stored").toHaveLength(1);
  expect(stored[0]).toMatchObject({ sender_id: sender.id, receiver_id: recipient.id, is_anonymous: false });
  expect(storedBodyPartsOf(stored[0].body_json).linkHrefs).toEqual([journeyLink.address]);
  expect(stored[0].image_paths).toHaveLength(1);
  expect(await storedImageSize(stored[0].image_paths[0])).toBe(picture.buffer.length);
  return stored[0].id;
}

/** The rules panel of the open page leads to a compose form that has loaded all its hashtags. */
export async function expectRulesLeadToCompose(page: Page): Promise<void> {
  const rules = await openRulesPanel(page);
  await rules.getByRole("button", { name: compose.writeKudosName, exact: true }).click();
  const dialog = compose.composeDialog(page);
  await expect(dialog).toBeVisible();
  await expect(rules).toBeHidden();
  await form.openHashtagList(page, dialog);
  await expect(compose.hashtagOptions(page)).toHaveCount(seededHashtags.length);
  await form.closeHashtagList(page, dialog);
  await compose.cancelButton(dialog).click();
  await expect(dialog).toBeHidden();
}
