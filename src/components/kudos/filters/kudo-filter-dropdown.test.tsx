// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isMenuOpen, menuButton, menuChoiceNames, menuChoices } from "../../shell/disclosure-menu-test-queries";
import { KudoFilterDropdown, type KudoFilterOption } from "./kudo-filter-dropdown";

// Screens JWpsISMAaM and WXK5AYB_rG with the filter bar 7zur22HAsh. A-05 is a
// provisional default: one value at most, and the chosen value clicked again
// clears it. The dropdown is a disclosure menu like the ones in the header; the
// chosen row carries aria-pressed="true".

const label = "Hashtag";
const options: KudoFilterOption[] = [
  { value: "1", label: "Toàn diện" },
  { value: "5", label: "Cống hiến" },
  { value: "13", label: "Quản lý xuất sắc" },
];

function renderDropdown(selected: string | null = null) {
  const onSelect = vi.fn<(value: string | null) => void>();
  render(
    <>
      <KudoFilterDropdown label={label} options={options} selected={selected} onSelect={onSelect} />
      <p>Outside the dropdown</p>
    </>,
  );
  return { onSelect, user: userEvent.setup() };
}

/** The assertion is what fails while the component renders nothing. */
function trigger(): HTMLButtonElement {
  expect(document.querySelector("button[aria-expanded]"), "the filter is a button with aria-expanded").not.toBeNull();
  return menuButton();
}

const withoutHash = (name: string) => name.replace(/^#\s*/, "");

afterEach(cleanup);

describe("KudoFilterDropdown (KB-10, KB-11)", () => {
  it("shows its label, starts closed, and lists the options in order after a click", async () => {
    const { user } = renderDropdown();
    expect(trigger().textContent?.trim()).toBe(label);
    expect(isMenuOpen()).toBe(false);
    expect(menuChoiceNames()).toEqual([]);

    await user.click(trigger());

    expect(isMenuOpen()).toBe(true);
    expect(menuChoiceNames().map(withoutHash)).toEqual(options.map((option) => option.label));
  });

  it("hands the clicked value to onSelect and closes", async () => {
    const { onSelect, user } = renderDropdown();
    await user.click(trigger());

    await user.click(menuChoices()[1]);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("5");
    expect(isMenuOpen()).toBe(false);
  });

  it("shows the chosen value on the button, marks its row, and clears it on a second click (A-05)", async () => {
    const { onSelect, user } = renderDropdown("5");
    expect(trigger().textContent).toContain("Cống hiến");
    await user.click(trigger());
    const pressed = menuChoices().map((choice) => choice.getAttribute("aria-pressed") === "true");
    expect(pressed).toEqual([false, true, false]);

    await user.click(menuChoices()[1]);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(null);
    expect(isMenuOpen()).toBe(false);
  });

  it("closes on Esc without choosing and returns the focus to the button (CM-13)", async () => {
    const { onSelect, user } = renderDropdown();
    await user.click(trigger());
    expect(menuChoices()).toHaveLength(options.length);

    await user.keyboard("{Escape}");

    expect(isMenuOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(onSelect).not.toHaveBeenCalled();
  });
});
