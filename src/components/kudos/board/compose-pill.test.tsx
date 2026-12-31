// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { AppModalProvider, useAppModals } from "../../../features/modals/app-modal-context";
import { ComposePill } from "./compose-pill";

// Screen MaZUn5xHXZ, row A.1. Phase 11 delivers the trigger only: the pill asks
// the shared modal state for "compose". The dialog itself arrives with Phase 12.

const label = "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?";

function OpenModalProbe() {
  return <output>{useAppModals().openModal ?? "none"}</output>;
}

afterEach(cleanup);

describe("ComposePill (KB-1)", () => {
  it("is a button with the sentence of the frame that opens the compose modal", async () => {
    render(
      <AppModalProvider>
        <ComposePill label={label} />
        <OpenModalProbe />
      </AppModalProvider>,
    );
    const pill = screen.queryByRole("button", { name: label });
    expect(pill, "the pill is a button named by its sentence").not.toBeNull();
    expect(screen.getByRole("status").textContent).toBe("none");

    await userEvent.setup().click(pill as HTMLElement);

    expect(screen.getByRole("status").textContent).toBe("compose");
  });
});
