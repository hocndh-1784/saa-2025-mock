// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import viMessages from "../../../../messages/vi.json";
import type { AddLinkInput } from "../../../features/kudos/rich-text/add-link-schema";
import { isInvalid, shownByRole, shownText } from "../compose/compose-test-queries";
import { LinkDialog } from "./link-dialog";

// Screen OyDLDuSGEa (Addlink Box), rows A to D.2. The title is the frame text
// "Thêm đường dẫn", not the spec text "Add link" (A-18). The fields are judged
// by addLinkSchema, and the texts are the provisional ones of the message file
// (A-13). The lower bound of five characters is an open question (D-136).

const labels = { title: "Thêm đường dẫn", text: "Text", url: "Link", cancel: "Hủy", save: "Lưu" };
const messages = viMessages.validation;
const validLink: AddLinkInput = { text: "Synthetic link text", url: "http://example.test/synthetic" };

function renderDialog() {
  const onCancel = vi.fn<() => void>();
  const onSave = vi.fn<(link: AddLinkInput) => void>();
  render(<LinkDialog labels={labels} messages={messages} onCancel={onCancel} onSave={onSave} />);
  return { onCancel, onSave, user: userEvent.setup() };
}

const textField = () => shownByRole<HTMLInputElement>("textbox", labels.text);
const urlField = () => shownByRole<HTMLInputElement>("textbox", labels.url);
const saveButton = () => shownByRole<HTMLButtonElement>("button", labels.save);
const cancelButton = () => shownByRole<HTMLButtonElement>("button", labels.cancel);

afterEach(cleanup);

describe("LinkDialog", () => {
  it("is a dialog named Thêm đường dẫn with empty Text and Link fields, Hủy and Lưu (AL-1, A-18)", () => {
    renderDialog();

    shownByRole("dialog", labels.title);
    expect(textField().value).toBe("");
    expect(urlField().value).toBe("");
    cancelButton();
    saveButton();
  });

  it("Lưu with a text and an http address reports the link once (AL-4)", async () => {
    const { onCancel, onSave, user } = renderDialog();
    await user.type(textField(), validLink.text);
    await user.type(urlField(), validLink.url);

    await user.click(saveButton());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(validLink);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("Lưu with empty fields shows both messages, marks both fields and reports nothing (AL-2, AL-3, AL-4)", async () => {
    const { onSave, user } = renderDialog();

    await user.click(saveButton());

    shownText(messages.link_text_required);
    shownText(messages.link_url_required);
    expect(isInvalid(textField())).toBe(true);
    expect(isInvalid(urlField())).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("checks the address when the field is left: javascript: shows the message, and Lưu reports nothing (AL-3, KC-14)", async () => {
    const { onSave, user } = renderDialog();
    await user.type(textField(), validLink.text);
    await user.type(urlField(), "javascript:alert(1)");

    await user.tab();

    shownText(messages.link_url_invalid);
    expect(isInvalid(urlField())).toBe(true);
    expect(isInvalid(textField())).toBe(false);

    await user.click(saveButton());
    expect(onSave).not.toHaveBeenCalled();
  });

  it("Hủy reports the cancel once and no link, whatever was typed (AL-5)", async () => {
    const { onCancel, onSave, user } = renderDialog();
    await user.type(textField(), validLink.text);
    await user.type(urlField(), validLink.url);

    await user.click(cancelButton());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
