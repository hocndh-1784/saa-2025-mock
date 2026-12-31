// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SecretBoxDialog, type SecretBoxDialogLabels, type SecretBoxDialogProps } from "./secret-box-dialog";

// Screen J3-4YFIpMM, rows A to D, with the texts split over the states as A-22 says.

const labels: SecretBoxDialogLabels = {
  titleBefore: "KHÁM PHÁ SECRET BOX CỦA BẠN",
  titleAfter: "MỞ SECRET BOX THÀNH CÔNG",
  instructionBefore: "Click vào box để mở",
  instructionAfter: "Click vào box để tiếp tục mở",
  unopenedCount: "Secretbox chưa mở",
  box: "Secret Box",
  close: "Đóng",
};

function renderDialog(state: Partial<SecretBoxDialogProps>) {
  const onOpenBox = vi.fn<() => void>();
  const onClose = vi.fn<() => void>();
  render(
    <SecretBoxDialog
      boxesLeft={1}
      receivedBadge={null}
      isOpening={false}
      errorMessage={null}
      labels={labels}
      onOpenBox={onOpenBox}
      onClose={onClose}
      {...state}
    />,
  );
  return { onOpenBox, onClose, user: userEvent.setup() };
}

/** The assertion is what fails while the component renders nothing. */
function dialogText(title: string): string {
  const dialog = screen.queryByRole("dialog", { name: title });
  expect(dialog, `a dialog named "${title}"`).not.toBeNull();
  return (dialog?.textContent ?? "").replace(/\s+/g, " ");
}

function button(name: string): HTMLButtonElement {
  const found = screen.queryByRole("button", { name });
  expect(found, `a button named "${name}"`).not.toBeNull();
  return found as HTMLButtonElement;
}

afterEach(cleanup);

describe("SecretBoxDialog", () => {
  it("shows the first title, its instruction and a two-digit count before an opening (SB-1)", () => {
    renderDialog({ boxesLeft: 5 });

    const text = dialogText(labels.titleBefore);
    expect(text).toContain(labels.instructionBefore);
    expect(text).toMatch(/Secretbox chưa mở\s*05/);
    expect(button(labels.box).disabled).toBe(false);
  });

  it("shows the badge and invites to go on while boxes remain (SB-2)", () => {
    renderDialog({ boxesLeft: 12, receivedBadge: "Stay Gold" });

    const text = dialogText(labels.titleAfter);
    expect(text).toContain(labels.instructionAfter);
    expect(text).toMatch(/Secretbox chưa mở\s*12/);
    expect(screen.queryByRole("img", { name: "Stay Gold" })).not.toBeNull();
    expect(button(labels.box).disabled).toBe(false);
  });

  it.each([
    ["after the last opening", "Revival", labels.titleAfter],
    ["when nothing was left to open", null, labels.titleBefore],
  ])("hides the instruction and disables the box at zero, %s (SB-3)", async (_label, receivedBadge, title) => {
    const { user, onOpenBox } = renderDialog({ boxesLeft: 0, receivedBadge });

    const text = dialogText(title);
    expect(text).not.toContain("Click vào box");
    expect(text).toMatch(/Secretbox chưa mở\s*00/);
    await user.click(button(labels.box));
    expect(onOpenBox).not.toHaveBeenCalled();
  });

  it("ignores clicks on the box while an opening is running (SB-2)", async () => {
    const { user, onOpenBox } = renderDialog({ boxesLeft: 2, isOpening: true });

    await user.dblClick(button(labels.box));

    expect(onOpenBox).not.toHaveBeenCalled();
  });

  it("asks for one opening per click on the box and closes with the close button (SB-2, SB-6)", async () => {
    const { user, onOpenBox, onClose } = renderDialog({ boxesLeft: 2 });

    await user.click(button(labels.box));
    expect(onOpenBox).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await user.click(button(labels.close));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("announces a failed opening and lets the visitor try again", () => {
    renderDialog({ errorMessage: "Synthetic error" });

    expect(screen.queryByRole("alert")?.textContent).toBe("Synthetic error");
    expect(button(labels.box).disabled).toBe(false);
  });
});
