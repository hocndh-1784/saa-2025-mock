// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ComposeActions, type ComposeDraft } from "./compose-actions";
import { isDisabled, shownByRole } from "./compose-test-queries";

// Screen ihQ26W78P2 (Viết Kudo), rows H, H.1 and H.2. OQ-04 is open: the
// default tested here is the disabled button of H.2, not the error frame.

const labels = { cancel: "Hủy", send: "Gửi" };

const complete: ComposeDraft = {
  receiverId: "00000000-0000-4000-8000-000000000034",
  bodyText: "Synthetic thanks",
  hashtagIds: [1],
};

function renderActions(draft: ComposeDraft, isSending = false) {
  const onCancel = vi.fn<() => void>();
  const onSend = vi.fn<() => void>();
  render(<ComposeActions draft={draft} isSending={isSending} labels={labels} onCancel={onCancel} onSend={onSend} />);
  return { onCancel, onSend, user: userEvent.setup() };
}

const sendButton = () => shownByRole<HTMLButtonElement>("button", labels.send);
const cancelButton = () => shownByRole<HTMLButtonElement>("button", labels.cancel);

afterEach(cleanup);

describe("ComposeActions: when Gửi may be pressed (KC-9, OQ-04 default)", () => {
  it.each([
    { missing: "no recipient", draft: { ...complete, receiverId: null } },
    { missing: "a body of spaces and line breaks only", draft: { ...complete, bodyText: " \n  " } },
    { missing: "no hashtag", draft: { ...complete, hashtagIds: [] } },
  ])("disables Gửi with $missing, and a click sends nothing", async ({ draft }) => {
    const { onSend, user } = renderActions(draft);

    expect(isDisabled(sendButton())).toBe(true);
    await user.click(sendButton());

    expect(onSend).not.toHaveBeenCalled();
  });

  it("enables Gửi once recipient, body and one hashtag are present, and a click sends once", async () => {
    const { onSend, user } = renderActions(complete);
    expect(isDisabled(sendButton())).toBe(false);

    await user.click(sendButton());

    expect(onSend).toHaveBeenCalledTimes(1);
  });
});

describe("ComposeActions while the request runs (KC-10)", () => {
  // The screen's guard only: the server does not refuse a repeated request (D-156 item 1).
  it("marks Gửi busy and disabled, and a click sends nothing", async () => {
    const { onSend, user } = renderActions(complete, true);

    expect(isDisabled(sendButton())).toBe(true);
    expect(sendButton().getAttribute("aria-busy")).toBe("true");
    await user.click(sendButton());

    expect(onSend).not.toHaveBeenCalled();
  });
});

describe("ComposeActions Hủy (KC-12)", () => {
  it("stays enabled with an incomplete form and reports the cancel once, without sending", async () => {
    const { onCancel, onSend, user } = renderActions({ receiverId: null, bodyText: "", hashtagIds: [] });
    expect(isDisabled(cancelButton())).toBe(false);

    await user.click(cancelButton());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();
  });
});
