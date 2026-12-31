// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import viMessages from "../../../../messages/vi.json";
import type { KudoActionErrorCode } from "../../../features/kudos/kudo-action-result";
import type { KudoValidationCode } from "../../../features/kudos/kudo-validation-codes";
import { ComposeErrorMessage, type ComposeErrorMessageProps } from "./compose-error-message";

// Which text the modal shows for the `error` of a failed action result. The
// texts are provisional project wording (A-13, D-131), so they are read from
// the message file and not retyped here.

const messages: ComposeErrorMessageProps["messages"] = {
  validation: viMessages.validation,
  errors: viMessages.errors,
};

function alertText(): string | null {
  const alert = screen.queryByRole("alert");
  return alert ? (alert.textContent ?? "").trim() : null;
}

afterEach(cleanup);

describe("ComposeErrorMessage (KC-13, A-13 text)", () => {
  it("shows the text of validation.<code> for a validation code, and nothing once the error is cleared", () => {
    const codes: KudoValidationCode[] = ["anonymous_images_not_supported", "body_not_allowed", "unknown_recipient"];
    const { rerender } = render(<ComposeErrorMessage error={codes[0]} messages={messages} />);

    for (const code of codes) {
      rerender(<ComposeErrorMessage error={code} messages={messages} />);
      expect(alertText(), `the alert for ${code}`).toBe(viMessages.validation[code]);
    }

    rerender(<ComposeErrorMessage error={null} messages={messages} />);
    expect(alertText()).toBeNull();
  });

  it("shows the text of errors.<code> for an action error code", () => {
    const codes: KudoActionErrorCode[] = ["unexpected", "upload_failed", "not_signed_in"];
    const { rerender } = render(<ComposeErrorMessage error={codes[0]} messages={messages} />);

    for (const code of codes) {
      rerender(<ComposeErrorMessage error={code} messages={messages} />);
      expect(alertText(), `the alert for ${code}`).toBe(viMessages.errors[code]);
    }
  });
});
