// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { AppModalProvider, useAppModals } from "../../../features/modals/app-modal-context";
import type { MyStats } from "../../../features/profile/my-stats-query";
import { MyStatsPanel, type MyStatsLabels } from "./my-stats-panel";

// Screen MaZUn5xHXZ, rows D.1 and D.1.2 to D.1.8. A-09 is a provisional default:
// "Mở quà" is disabled when the viewer has no unopened box. Phase 11 delivers
// the trigger only; the secret box dialog arrives with Phase 15.

const labels: MyStatsLabels = {
  kudosReceived: "Số Kudos bạn nhận được:",
  kudosSent: "Số Kudos bạn đã gửi:",
  heartsReceived: "Số tim bạn nhận được:",
  boxesOpened: "Số Secret Box bạn đã mở:",
  boxesUnopened: "Số Secret Box chưa mở:",
  openGift: "Mở quà",
};

const stats: MyStats = { kudosReceived: 50, kudosSent: 12, heartsReceived: 32, boxesOpened: 2, boxesUnopened: 3 };

function OpenModalProbe() {
  return <output>{useAppModals().openModal ?? "none"}</output>;
}

function renderPanel(shown: MyStats) {
  render(
    <AppModalProvider>
      <div data-testid="panel">
        <MyStatsPanel stats={shown} labels={labels} />
      </div>
      <OpenModalProbe />
    </AppModalProvider>,
  );
  return userEvent.setup();
}

/** The assertion is what fails while the component renders nothing. */
function openGiftButton(): HTMLButtonElement {
  const button = screen.queryByRole("button", { name: labels.openGift });
  expect(button, 'the panel has a button named "Mở quà"').not.toBeNull();
  return button as HTMLButtonElement;
}

const openModal = () => screen.getByRole("status").textContent;

afterEach(cleanup);

describe("MyStatsPanel (KB-16)", () => {
  it("shows the five numbers after their labels, in the order of the frame", () => {
    renderPanel(stats);

    const text = (screen.getByTestId("panel").textContent ?? "").replace(/\s+/g, " ");
    const order = /nhận được:\s*50.*đã gửi:\s*12.*tim bạn nhận được:\s*32.*đã mở:\s*2.*chưa mở:\s*3/;
    expect(text).toMatch(order);
  });

  it("disables Mở quà when no box is unopened, and a click opens nothing (A-09)", async () => {
    const user = renderPanel({ ...stats, boxesUnopened: 0 });
    expect(openGiftButton().disabled).toBe(true);

    await user.click(openGiftButton());

    expect(openModal()).toBe("none");
  });

  it("opens the secret box modal from Mở quà when a box is unopened (A-09)", async () => {
    const user = renderPanel(stats);
    expect(openGiftButton().disabled).toBe(false);
    expect(openModal()).toBe("none");

    await user.click(openGiftButton());

    expect(openModal()).toBe("secret-box");
  });
});
