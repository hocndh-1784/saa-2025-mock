import { expect, test, type Locator, type Page } from "@playwright/test";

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
  allKudosCards,
  bodyEditor,
  bodyPlaceholder,
  frameText,
  linkDialog,
  linkSaveButton,
  linkTextField,
  linkUrlField,
  sunnerOption,
  toolbarButton,
  toolbarNames,
} from "./support/kudo-compose-locators";
import { allowedBodyKeys, storedBodyPartsOf } from "./support/kudo-compose-stored-body-parts";

// Screen ihQ26W78P2 (Viết Kudo), rows C, C.1 to C.6, D and D.1. The rules of
// the link dialog itself are in kudo-compose-link-dialog.spec.ts.
//
// These tests show what the screen and its server action store. They are not a
// security boundary: a signed-in user can call send_kudo directly and skip the
// app's body checks (D-156 item 2).

test.describe.configure({ mode: "default" });

const hashtag = "Aim High";
const linkText = "Synthetic e2e link";
const linkAddress = "https://example.test/synthetic-e2e-editor-link";

/** Every seeded name starts with "Sunner", so the letters that find one person are those of the given name. */
function givenNameOf(sunner: SeededSunner): string {
  const [, givenName = sunner.fullName] = sunner.fullName.split(" ");
  return givenName;
}

let sender: SeededSunner;
let recipient: SeededSunner;
let mentioned: SeededSunner;
let marker = "";

/** Test-side contract: a toolbar button leaves the caret in the body. */
async function toggle(dialog: Locator, name: string, pressed: boolean): Promise<void> {
  const button = toolbarButton(dialog, name);
  await clickWhenVisible(button);
  await expect(button).toHaveAttribute("aria-pressed", String(pressed));
  await expect(bodyEditor(dialog)).toBeFocused();
}

async function typeWithToolbarMark(page: Page, dialog: Locator, name: string, text: string): Promise<void> {
  await toggle(dialog, name, true);
  await page.keyboard.type(text);
  await toggle(dialog, name, false);
  await page.keyboard.type(" ");
}

test.describe("Viết Kudo body editor", { tag: "@phase-12" }, () => {
  test.beforeAll(async () => {
    sender = await seededSunner(composeAccounts.sender);
    recipient = await seededSunner(composeAccounts.recipient);
    mentioned = await seededSunner(composeAccounts.boardRecipient);
  });

  test.beforeEach(() => {
    marker = newMarker("editor");
  });

  test.afterEach(async () => {
    await removeKudos(marker);
  });

  test("a body with bold, italic, strike, a mention, a numbered list, a quote and a link is sent from the editor and stored as applied (KC-4, KC-5, D-156 item 12)", async ({
    page,
  }) => {
    const dialog = await openComposeModalAs(page, sender);
    const editor = bodyEditor(dialog);
    await expect(editor).toBeVisible();
    await expect.poll(() => bodyPlaceholder(editor)).toBe(frameText.bodyPlaceholder);
    await expect(dialog.getByText(frameText.mentionHint)).toBeVisible();
    await chooseRecipient(page, dialog, recipient);
    await pickHashtags(page, dialog, [hashtag]);

    await typeBody(page, dialog, `${marker} `);
    await typeWithToolbarMark(page, dialog, toolbarNames.bold, "bold");
    await page.keyboard.press("ControlOrMeta+i");
    await expect(toolbarButton(dialog, toolbarNames.italic)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.type("italic");
    await page.keyboard.press("ControlOrMeta+i");
    await page.keyboard.type(" ");
    await typeWithToolbarMark(page, dialog, toolbarNames.strike, "strike");

    await page.keyboard.type(`@${givenNameOf(mentioned)}`);
    await clickWhenVisible(sunnerOption(page, mentioned.fullName));
    await expect(editor).toContainText(mentioned.fullName);
    await expect(editor, "the caret is back in the body after a mention").toBeFocused();

    await page.keyboard.press("Enter");
    await toggle(dialog, toolbarNames.orderedList, true);
    await page.keyboard.type("first");
    await page.keyboard.press("Enter");
    await page.keyboard.type("second");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(toolbarButton(dialog, toolbarNames.orderedList)).toHaveAttribute("aria-pressed", "false");
    await toggle(dialog, toolbarNames.quote, true);
    await page.keyboard.type("quoted ");
    await clickWhenVisible(toolbarButton(dialog, toolbarNames.link));
    const link = linkDialog(page);
    await expect(linkTextField(link)).toBeVisible();
    await linkTextField(link).fill(linkText);
    await linkUrlField(link).fill(linkAddress);
    await linkSaveButton(link).click();
    await expect(link).toBeHidden();
    await expect(editor.locator("ol > li")).toHaveCount(2);
    await expect(editor.locator("blockquote")).toContainText("quoted");
    await expect(editor.locator("a")).toHaveText(linkText);

    await sendAndExpectClosed(dialog);

    // The server stores the body its own parser rebuilt and refuses any other
    // key with body_not_allowed, so the schema and key checks at the end cannot
    // fail alone. The proof for D-156 item 12 is that this send, with every
    // format applied, closed the modal and stored the parts below.
    const stored = await storedKudos(marker);
    expect(stored, "the send with every format applied stored one kudos").toHaveLength(1);
    const body = stored[0].body_json;
    const parts = storedBodyPartsOf(body);
    expect(parts.nodeTypes.sort()).toEqual([
      "blockquote",
      "doc",
      "listItem",
      "mention",
      "orderedList",
      "paragraph",
      "text",
    ]);
    expect(parts.markTypes.sort()).toEqual(["bold", "italic", "link", "strike"]);
    expect(parts.textByMark).toEqual({ bold: "bold", italic: "italic", strike: "strike", link: linkText });
    expect(parts.linkHrefs).toEqual([linkAddress]);
    expect(parts.mentionIds).toEqual([mentioned.id]);
    expect(stored[0].body_text).toContain(marker);
    expect(kudoBodySchema.safeParse(body).success, "the stored body passes kudoBodySchema").toBe(true);
    expect(allowedBodyKeys, "the body uses whitelisted keys only").toEqual(expect.arrayContaining(parts.keys));
  });

  test("text typed as HTML or script is stored and shown as text (KC-14)", async ({ page }) => {
    const typed = `<img src=x onerror="window.kudoComposeXss=1"><script>window.kudoComposeXss=1</script><b>${marker}</b>`;
    const dialog = await openComposeModalAs(page, sender);
    await chooseRecipient(page, dialog, recipient);
    await pickHashtags(page, dialog, [hashtag]);
    await typeBody(page, dialog, typed);
    await expect(bodyEditor(dialog).locator('img[src="x"], script')).toHaveCount(0);

    await sendAndExpectClosed(dialog);

    const stored = await storedKudos(marker);
    expect(stored, "one kudos was stored").toHaveLength(1);
    expect(stored[0].body_text).toBe(typed);
    expect(kudoBodySchema.safeParse(stored[0].body_json).success, "the stored body passes kudoBodySchema").toBe(true);
    const parts = storedBodyPartsOf(stored[0].body_json);
    expect(parts.nodeTypes.sort()).toEqual(["doc", "paragraph", "text"]);
    expect(parts.markTypes).toEqual([]);

    await page.goto("/kudos");
    const card = allKudosCards(page).filter({ hasText: marker });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(typed);
    await expect(card.locator('img[src="x"], script')).toHaveCount(0);
    expect(await page.evaluate(() => "kudoComposeXss" in window), "no typed script ran").toBe(false);
  });
});
