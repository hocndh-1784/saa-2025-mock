// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { AppModalProvider } from "../../../features/modals/app-modal-context";
import { useModalDialog } from "../../shared/use-modal-dialog";
import { MyStatsPanel, type MyStatsLabels } from "./my-stats-panel";

// CM-8 after the last box: the gift button is disabled by then and can take no focus.

const labels: MyStatsLabels = {
  kudosReceived: "received",
  kudosSent: "sent",
  heartsReceived: "hearts",
  boxesOpened: "opened",
  boxesUnopened: "unopened",
  openGift: "Mở quà",
};

function Dialog() {
  const panelRef = useRef<HTMLDivElement>(null);
  useModalDialog(panelRef, () => undefined);
  return <div ref={panelRef} role="dialog" tabIndex={-1} />;
}

const page = (boxesUnopened: number, isDialogOpen: boolean) => (
  <AppModalProvider>
    <MyStatsPanel
      stats={{ kudosReceived: 0, kudosSent: 0, heartsReceived: 0, boxesOpened: 0, boxesUnopened }}
      labels={labels}
    />
    {isDialogOpen ? <Dialog /> : null}
  </AppModalProvider>
);

const giftButton = () => screen.getByRole("button", { name: labels.openGift });

afterEach(cleanup);

describe("focus around the gift button", () => {
  it.each([
    ["the numbers arrive while the dialog is open", [page(0, true), page(0, false)]],
    ["the numbers arrive after the dialog has closed", [page(1, false), page(0, false)]],
  ])("stays on the statistics panel after the last box when %s", (_label, steps) => {
    const { rerender } = render(page(1, false));
    const panel = giftButton().parentElement;
    act(() => giftButton().focus());
    rerender(page(1, true));
    expect(document.activeElement).toBe(screen.getByRole("dialog"));

    for (const step of steps) {
      rerender(step);
    }

    expect(document.activeElement).toBe(panel);
  });

  it("returns to the gift button while a box is left", () => {
    const { rerender } = render(page(2, false));
    act(() => giftButton().focus());
    rerender(page(2, true));

    rerender(page(1, false));

    expect(document.activeElement).toBe(giftButton());
  });
});
