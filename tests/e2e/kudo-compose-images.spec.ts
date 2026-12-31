import { expect, test } from "@playwright/test";

import viMessages from "../../messages/vi.json";
import {
  composeAccounts,
  imageFilesOf,
  removeImageFilesOf,
  removeKudos,
  seededSunner,
  storedImageSize,
  storedKudoIds,
  storedKudos,
  type SeededSunner,
} from "./support/kudo-compose-database";
import {
  attachImage,
  clickWhenVisible,
  expectRecipientShown,
  fillRequiredFields,
  isDecoded,
  newMarker,
  openComposeModalAs,
  sendAndExpectClosed,
} from "./support/kudo-compose-form-steps";
import {
  addImageButton,
  anonymousCheckbox,
  bodyEditor,
  imageFileInput,
  removeImageButton,
  sendButton,
  thumbnails,
} from "./support/kudo-compose-locators";
import {
  imageMaxBytes,
  nearLimitPngBytes,
  pngAboveTheImageLimit,
  pngJustUnderTheImageLimit,
  serverActionDefaultBodyLimit,
  smallPng,
  textNamedAsPng,
} from "./support/kudo-compose-png";
import { watchImageUploads } from "./support/kudo-compose-server-action-requests";

// Screen ihQ26W78P2 (Viết Kudo), rows F and F.1 to F.5, with the limits of
// A-16. Every picture is generated in memory. This is the only spec that
// uploads as its sender, so it may empty that account's folder after each test.
//
// What these tests do not show: the bucket has no upload quota, any signed-in
// user can read every file in it (D-124), and a user can call the storage API
// directly and skip the app's size and type checks (D-156).

test.describe.configure({ mode: "default" });

const hashtags = ["Hiệu suất cao"];

let sender: SeededSunner;
let recipient: SeededSunner;
let marker = "";

test.beforeAll(async () => {
  sender = await seededSunner(composeAccounts.sender);
  recipient = await seededSunner(composeAccounts.recipient);
  await removeImageFilesOf(sender.id);
});

test.beforeEach(() => {
  marker = newMarker("images");
});

test.afterEach(async () => {
  try {
    await removeKudos(marker);
  } finally {
    await removeImageFilesOf(sender.id);
  }
});

test.describe("Viết Kudo images of a named sender (KC-7, A-16)", { tag: "@phase-12" }, () => {
  test("a picture leaves with its x, five show as thumbnails, a sixth cannot be added, and the sent kudos lists the five stored files", async ({
    page,
  }) => {
    const files = [0, 1, 2, 3, 4].map(smallPng);
    const dialog = await openComposeModalAs(page, sender);
    await expect(addImageButton(dialog)).toBeVisible();

    await attachImage(dialog, smallPng(5), 1);
    await clickWhenVisible(removeImageButton(dialog, 1));
    await expect(thumbnails(dialog), "the x takes the picture out of the form").toHaveCount(0);

    for (const [index, file] of files.entries()) {
      await attachImage(dialog, file, index + 1);
      await expect(removeImageButton(dialog, index + 1)).toBeVisible();
      await expect.poll(() => isDecoded(thumbnails(dialog).nth(index)), "the thumbnail shows the picture").toBe(true);
    }
    await expect(addImageButton(dialog), "+ Image is hidden at five").toBeHidden();
    await expect(imageFileInput(dialog), "no picker is left for a sixth picture").toHaveCount(0);

    await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
    await sendAndExpectClosed(dialog);

    const stored = await storedKudos(marker);
    expect(stored, "one kudos was stored").toHaveLength(1);
    const paths = stored[0].image_paths;
    expect(paths).toHaveLength(5);
    for (const [index, path] of paths.entries()) {
      expect(path.startsWith(`${sender.id}/`), "the path lies in the sender's folder").toBe(true);
      expect(await storedImageSize(path), `file ${index + 1} is stored with its own size`).toBe(
        files[index].buffer.length,
      );
    }
  });

  test("a picture with a .png name whose bytes are no image is refused with the message", async ({ page }) => {
    const dialog = await openComposeModalAs(page, sender);
    await expect(imageFileInput(dialog)).toHaveCount(1);

    await imageFileInput(dialog).setInputFiles(textNamedAsPng());

    await expect(dialog.getByText(viMessages.validation.image_type_not_allowed)).toBeVisible();
    await expect(thumbnails(dialog)).toHaveCount(0);
    expect(await imageFilesOf(sender.id), "nothing was stored").toEqual([]);
  });

  test("a picture above 5,242,880 bytes is refused with the message and nothing is stored", async ({ page }) => {
    const file = pngAboveTheImageLimit();
    expect(file.buffer.length).toBeGreaterThan(imageMaxBytes);
    const dialog = await openComposeModalAs(page, sender);
    await expect(imageFileInput(dialog)).toHaveCount(1);

    await imageFileInput(dialog).setInputFiles(file);

    await expect(dialog.getByText(viMessages.validation.image_too_large)).toBeVisible();
    await expect(thumbnails(dialog)).toHaveCount(0);
    expect(await imageFilesOf(sender.id), "nothing was stored").toEqual([]);
  });
});

test.describe(
  "Viết Kudo image of full size through the upload server action (forces a bodySizeLimit that admits 5,242,880 bytes plus form overhead, D-154)",
  { tag: "@phase-12" },
  () => {
    test("a picture of 5,240,000 bytes is uploaded by a server action, stored whole and sent (A-16)", async ({ page }) => {
      const file = pngJustUnderTheImageLimit();
      expect(file.buffer.length).toBe(nearLimitPngBytes);
      expect(nearLimitPngBytes).toBeGreaterThan(serverActionDefaultBodyLimit);
      expect(nearLimitPngBytes).toBeLessThanOrEqual(imageMaxBytes);
      const dialog = await openComposeModalAs(page, sender);
      const uploads = watchImageUploads(page);

      await attachImage(dialog, file, 1);
      await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
      await sendAndExpectClosed(dialog);

      expect(uploads(), "the picture left the page in one server action request").toHaveLength(1);
      expect((await uploads()[0].response())?.status()).toBe(200);
      const stored = await storedKudos(marker);
      expect(stored, "one kudos was stored").toHaveLength(1);
      expect(stored[0].image_paths).toHaveLength(1);
      expect(await storedImageSize(stored[0].image_paths[0])).toBe(file.buffer.length);
    });
  },
);

test.describe(
  "Viết Kudo anonymous with an image (D-112, D-121: provisional, fails closed, not approved product behaviour)",
  { tag: "@phase-12" },
  () => {
    test("provisional choice for D-112: Gửi stays enabled with the anonymous option and an image, and the server refusal is shown with nothing stored", async ({
      page,
    }) => {
      const dialog = await openComposeModalAs(page, sender);
      await attachImage(dialog, smallPng(0), 1);
      await expect(anonymousCheckbox(dialog), "the option is off by default (KC-8)").not.toBeChecked();
      await anonymousCheckbox(dialog).check();
      await fillRequiredFields(page, dialog, { recipient, bodyText: marker, hashtags });
      await expect(sendButton(dialog)).toBeEnabled();

      await clickWhenVisible(sendButton(dialog));

      await expect(dialog.getByText(viMessages.validation.anonymous_images_not_supported)).toBeVisible();
      await expect(dialog).toBeVisible();
      await expect(bodyEditor(dialog)).toContainText(marker);
      await expectRecipientShown(dialog, recipient.fullName);
      await expect(thumbnails(dialog)).toHaveCount(1);
      await expect(anonymousCheckbox(dialog)).toBeChecked();
      expect(await storedKudoIds(marker), "no kudos was stored").toEqual([]);
    });
  },
);
