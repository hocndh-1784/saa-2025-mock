// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { AnonymousOption } from "./anonymous-option";
import { isShownByRole, shownByRole } from "./compose-test-queries";

// Screen ihQ26W78P2 (Viết Kudo), row G. The nickname field has no design data
// (frame p9vFVBE_tc); its name "Biệt danh" is a choice of the tests. OQ-06 is
// open: the default tested here is an optional nickname of 50 characters at most.

const labels = { anonymous: "Gửi lời cám ơn và ghi nhận ẩn danh", nickname: "Biệt danh" };

type OptionWithStateProps = {
  startsAnonymous: boolean;
  onAnonymousChange: (isAnonymous: boolean) => void;
  onNicknameChange: (nickname: string) => void;
};

/** Holds the two values as the compose form will, so a click and typed text show their effect. */
function OptionWithState({ startsAnonymous, onAnonymousChange, onNicknameChange }: OptionWithStateProps) {
  const [isAnonymous, setIsAnonymous] = useState(startsAnonymous);
  const [nickname, setNickname] = useState("");
  return (
    <AnonymousOption
      isAnonymous={isAnonymous}
      nickname={nickname}
      labels={labels}
      onAnonymousChange={(next) => {
        onAnonymousChange(next);
        setIsAnonymous(next);
      }}
      onNicknameChange={(next) => {
        onNicknameChange(next);
        setNickname(next);
      }}
    />
  );
}

function renderOption(startsAnonymous = false) {
  const onAnonymousChange = vi.fn<(isAnonymous: boolean) => void>();
  const onNicknameChange = vi.fn<(nickname: string) => void>();
  render(
    <OptionWithState
      startsAnonymous={startsAnonymous}
      onAnonymousChange={onAnonymousChange}
      onNicknameChange={onNicknameChange}
    />,
  );
  return { onAnonymousChange, onNicknameChange, user: userEvent.setup() };
}

const checkbox = () => shownByRole<HTMLInputElement>("checkbox", labels.anonymous);
const isChecked = () => checkbox().checked || checkbox().getAttribute("aria-checked") === "true";
const nicknameIsShown = () => isShownByRole("textbox", labels.nickname);

afterEach(cleanup);

describe("AnonymousOption (KC-8, OQ-06 default)", () => {
  it("is off by default and shows no nickname field", () => {
    renderOption();

    expect(isChecked()).toBe(false);
    expect(nicknameIsShown()).toBe(false);
  });

  it("shows the nickname field when switched on, and hides it when switched off again", async () => {
    const { onAnonymousChange, user } = renderOption();
    expect(isChecked()).toBe(false);

    await user.click(checkbox());
    expect(onAnonymousChange).toHaveBeenLastCalledWith(true);
    expect(isChecked()).toBe(true);
    expect(nicknameIsShown()).toBe(true);

    await user.click(checkbox());
    expect(onAnonymousChange).toHaveBeenLastCalledWith(false);
    expect(nicknameIsShown()).toBe(false);
  });

  it("takes a nickname of 50 characters at most", async () => {
    const fifty = "n".repeat(sendKudoLimits.nicknameMaxLength);
    const { onNicknameChange, user } = renderOption(true);
    const field = shownByRole<HTMLInputElement>("textbox", labels.nickname);

    await user.type(field, `${fifty}x`);

    expect(field.value).toBe(fifty);
    expect(onNicknameChange).toHaveBeenLastCalledWith(fifty);
  });
});
