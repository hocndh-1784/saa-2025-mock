// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ComingSoonProvider, useCloseOnComingSoon, useComingSoon } from "./use-coming-soon";

const message = "Sắp ra mắt";

function DestinationWithoutScreen() {
  const showComingSoon = useComingSoon();
  return (
    <button type="button" onClick={showComingSoon}>
      Sun* Kudos
    </button>
  );
}

function OpenMenu({ onClose }: { onClose: () => void }) {
  useCloseOnComingSoon(onClose);
  return null;
}

function renderWithMenu(onClose: () => void = () => undefined) {
  render(
    <ComingSoonProvider message={message}>
      <DestinationWithoutScreen />
      <OpenMenu onClose={onClose} />
    </ComingSoonProvider>,
  );
}

const clickDestination = () => fireEvent.click(screen.getByRole("button", { name: "Sun* Kudos" }));
const toastText = () => screen.getByRole("status").textContent;
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("coming-soon toast (CM-1)", () => {
  it("shows nothing until a destination without a screen is chosen", () => {
    renderWithMenu();

    expect(toastText()).toBe("");
  });

  it("shows the message for three seconds", () => {
    renderWithMenu();

    clickDestination();
    expect(toastText()).toBe(message);

    wait(2999);
    expect(toastText()).toBe(message);

    wait(1);
    expect(toastText()).toBe("");
  });

  it("starts the three seconds again on a second choice", () => {
    renderWithMenu();

    clickDestination();
    wait(2000);
    clickDestination();
    wait(2999);
    expect(toastText()).toBe(message);

    wait(1);
    expect(toastText()).toBe("");
  });

  it("closes an open menu", () => {
    const onClose = vi.fn();
    renderWithMenu(onClose);

    clickDestination();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stops closing a menu that is gone", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ComingSoonProvider message={message}>
        <DestinationWithoutScreen />
        <OpenMenu onClose={onClose} />
      </ComingSoonProvider>,
    );
    rerender(
      <ComingSoonProvider message={message}>
        <DestinationWithoutScreen />
      </ComingSoonProvider>,
    );

    clickDestination();

    expect(onClose).not.toHaveBeenCalled();
  });
});
