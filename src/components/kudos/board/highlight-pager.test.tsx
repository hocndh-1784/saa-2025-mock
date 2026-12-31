// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HighlightPager } from "./highlight-pager";

// Screen MaZUn5xHXZ, rows B.5 and B.5.1 to B.5.3. The arrows are drawn as icons;
// their names are passed in. A-06 is a provisional default: with fewer than
// five cards the label counts the cards there are.

const previousLabel = "Kudos trước";
const nextLabel = "Kudos tiếp theo";

function renderPager(index: number, total: number) {
  const onPrevious = vi.fn<() => void>();
  const onNext = vi.fn<() => void>();
  render(
    <HighlightPager
      index={index}
      total={total}
      previousLabel={previousLabel}
      nextLabel={nextLabel}
      onPrevious={onPrevious}
      onNext={onNext}
    />,
  );
  return { onPrevious, onNext, user: userEvent.setup() };
}

/** The assertion is what fails while the component renders nothing. */
function arrow(name: string): HTMLButtonElement {
  const button = screen.queryByRole("button", { name });
  expect(button, `the pager has a button named "${name}"`).not.toBeNull();
  return button as HTMLButtonElement;
}

afterEach(cleanup);

describe("HighlightPager (KB-3, A-06)", () => {
  it("shows n/N between two enabled arrows in the middle, and each arrow calls its handler", async () => {
    const { onPrevious, onNext, user } = renderPager(1, 5);
    expect(arrow(previousLabel).disabled).toBe(false);
    expect(arrow(nextLabel).disabled).toBe(false);
    expect(screen.queryByText("2/5")).not.toBeNull();

    await user.click(arrow(nextLabel));
    await user.click(arrow(previousLabel));

    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrevious).toHaveBeenCalledTimes(1);
  });

  it("disables the previous arrow on the first card", async () => {
    const { onPrevious, user } = renderPager(0, 5);
    expect(arrow(previousLabel).disabled).toBe(true);
    expect(arrow(nextLabel).disabled).toBe(false);
    expect(screen.queryByText("1/5")).not.toBeNull();

    await user.click(arrow(previousLabel));

    expect(onPrevious).not.toHaveBeenCalled();
  });

  it("disables the next arrow on the last card, and both arrows when there is one card", () => {
    renderPager(4, 5);
    expect(arrow(nextLabel).disabled).toBe(true);
    expect(arrow(previousLabel).disabled).toBe(false);
    expect(screen.queryByText("5/5")).not.toBeNull();
    cleanup();

    renderPager(0, 1);
    expect(arrow(previousLabel).disabled).toBe(true);
    expect(arrow(nextLabel).disabled).toBe(true);
    expect(screen.queryByText("1/1")).not.toBeNull();
  });
});
