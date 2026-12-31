import type { Locator, Page } from "@playwright/test";

import { main } from "./shell-locators";

// Screens ihQ26W78P2 (Viết Kudo), OyDLDuSGEa (Addlink Box) and p9zO-c4a4x
// (Dropdown list hashtag). `frameText` is quoted from the spec rows and frame
// text nodes. Everything under "test-side contract" is a choice of the tests,
// because the design gives the control no role or name; one edit here changes
// every compose spec.

export const composeTitle = "Gửi lời cám ơn và ghi nhận đến đồng đội";
export const writeKudosName = "Viết KUDOS";
export const boardHeading = "Hệ thống ghi nhận lời cảm ơn";
export const boardPillName = "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?";
export const syntheticMarkerPrefix = "Synthetic e2e";

export const frameText = {
  recipientLabel: "Người nhận",
  recipientPlaceholder: "Tìm kiếm",
  bodyPlaceholder: "Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé!",
  mentionHint: "Bạn có thể “@ + tên” để nhắc tới đồng nghiệp khác",
  limitOfFive: "Tối đa 5",
  anonymous: "Gửi lời cám ơn và ghi nhận ẩn danh",
  cancel: "Hủy",
  send: "Gửi",
  titleHelpLines: ["Ví dụ: Người truyền động lực cho tôi.", "Danh hiệu sẽ hiển thị làm tiêu đề Kudos của bạn."],
  linkDialogTitle: "Thêm đường dẫn",
  linkText: "Text",
  linkUrl: "Link",
  linkSave: "Lưu",
  anonymousSenderName: "Ẩn danh",
} as const;

// Test-side contract: names of controls the design draws as icons or leaves unnamed.
export const toolbarNames = {
  bold: "In đậm",
  italic: "In nghiêng",
  strike: "Gạch ngang",
  orderedList: "Danh sách đánh số",
  link: "Chèn đường dẫn",
  quote: "Trích dẫn",
} as const;
export const titleFieldName = "Danh hiệu";
export const nicknameFieldName = "Biệt danh";
export const removeHashtagName = (hashtag: string) => `Xóa hashtag ${hashtag}`;
export const thumbnailName = (position: number) => `Ảnh đính kèm ${position}`;
export const removeImageName = (position: number) => `Xóa ảnh ${position}`;

export const composeDialog = (page: Page) => page.getByRole("dialog", { name: composeTitle });
export const cancelButton = (dialog: Locator) => dialog.getByRole("button", { name: frameText.cancel, exact: true });
export const sendButton = (dialog: Locator) => dialog.getByRole("button", { name: frameText.send, exact: true });

// Test-side contract: the recipient field is a combobox named by its label and
// its results are options. How a chosen Sunner shows is in `expectRecipientShown`.
export const recipientField = (dialog: Locator) =>
  dialog.getByRole("combobox", { name: new RegExp(frameText.recipientLabel) });
export const sunnerOption = (page: Page, fullName: string) => page.getByRole("option", { name: fullName });
export const avatarImages = (dialog: Locator) => dialog.locator('img[src*="avatar-"]');

// Test-side contract: the body is the one editable region of the modal, and a
// toolbar button reports its state with aria-pressed.
export const bodyEditor = (dialog: Locator) => dialog.locator('[contenteditable="true"]');
export const toolbarButton = (dialog: Locator, name: string) => dialog.getByRole("button", { name, exact: true });

/** Test-side contract: the empty body carries its placeholder in aria-placeholder or data-placeholder. */
export const bodyPlaceholder = (editor: Locator) =>
  editor.evaluate((element) => {
    for (const holder of [element, ...element.querySelectorAll("*")]) {
      const text = holder.getAttribute("aria-placeholder") ?? holder.getAttribute("data-placeholder");
      if (text) {
        return text;
      }
    }
    return "";
  });
export const titleField = (dialog: Locator) => dialog.getByRole("textbox", { name: new RegExp(titleFieldName) });

// Test-side contract: the hashtag list is a listbox named "Hashtag" whose rows
// are options with aria-selected. It may stay open after a choice or close.
export const addHashtagButton = (dialog: Locator) => dialog.getByRole("button", { name: /^\+?\s*Hashtag$/ });
export const hashtagList = (page: Page) => page.getByRole("listbox", { name: /Hashtag/ });
export const hashtagOptions = (page: Page) => hashtagList(page).getByRole("option");
export const hashtagOption = (page: Page, hashtag: string) => hashtagList(page).getByRole("option", { name: hashtag });
export const removeHashtagButton = (dialog: Locator, hashtag: string) =>
  dialog.getByRole("button", { name: removeHashtagName(hashtag), exact: true });
export const removeHashtagButtons = (dialog: Locator) => dialog.getByRole("button", { name: /^Xóa hashtag / });

// Test-side contract: the picker is a file input inside the modal, absent or
// disabled at five images; a thumbnail is an image named by its position.
export const addImageButton = (dialog: Locator) => dialog.getByRole("button", { name: /^\+?\s*Image$/ });
export const imageFileInput = (dialog: Locator) => dialog.locator('input[type="file"]:not([disabled])');
export const thumbnails = (dialog: Locator) => dialog.getByRole("img", { name: /^Ảnh đính kèm \d$/ });
export const removeImageButton = (dialog: Locator, position: number) =>
  dialog.getByRole("button", { name: removeImageName(position), exact: true });

export const anonymousCheckbox = (dialog: Locator) => dialog.getByRole("checkbox", { name: frameText.anonymous });
export const nicknameField = (dialog: Locator) => dialog.getByRole("textbox", { name: new RegExp(nicknameFieldName) });

export const linkDialog = (page: Page) => page.getByRole("dialog", { name: frameText.linkDialogTitle });
export const linkTextField = (dialog: Locator) => dialog.getByRole("textbox", { name: frameText.linkText, exact: true });
export const linkUrlField = (dialog: Locator) => dialog.getByRole("textbox", { name: frameText.linkUrl, exact: true });
export const linkSaveButton = (dialog: Locator) =>
  dialog.getByRole("button", { name: frameText.linkSave, exact: true });

// The board of Phase 11, as its own tests find it: a region named "ALL KUDOS"
// with one article per card, and a sidebar row of label then number.
export const allKudosCards = (page: Page) =>
  main(page).getByRole("region", { name: "ALL KUDOS" }).getByRole("article");
export const sentCounterRow = (page: Page) =>
  main(page)
    .getByRole("complementary")
    .getByText(/^Số Kudos bạn đã gửi:\s*\d+$/);

/** True when the modal is announced as modal, by attribute or as a native modal dialog. */
export const isModal = (dialog: Locator) =>
  dialog.evaluate((element) => element.getAttribute("aria-modal") === "true" || element.matches(":modal"));

/**
 * How strongly the page is covered at its left edge, from 0 (nothing painted
 * over it) to 1 (hidden behind a solid colour). A dimmed page lies in between.
 */
export function dimmingOverPage(page: Page): Promise<number> {
  return page.evaluate(() => {
    const element = document.elementFromPoint(4, Math.floor(window.innerHeight / 2));
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!element || !context) {
      return 0;
    }
    // A native modal dialog is itself the element under its backdrop.
    const style =
      element instanceof HTMLDialogElement ? getComputedStyle(element, "::backdrop") : getComputedStyle(element);
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = style.backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return (context.getImageData(0, 0, 1, 1).data[3] / 255) * Number(style.opacity);
  });
}
