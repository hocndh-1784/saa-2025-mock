// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Locale } from "../../lib/locale/locale-cookie";
import { isMenuOpen, menuButton, menuChoice, menuChoiceNames } from "./disclosure-menu-test-queries";
import { LanguageMenu } from "./language-menu";

// Screen hUyaaugye2 (Dropdown-ngôn ngữ), rows A, A.1 "VN" and A.2 "EN".

function renderMenu(currentLocale: Locale = "vi") {
  const onSelectLocale = vi.fn<(locale: Locale) => void>();
  render(
    <>
      <LanguageMenu currentLocale={currentLocale} onSelectLocale={onSelectLocale} />
      <p>Outside the menu</p>
    </>,
  );
  return { onSelectLocale, user: userEvent.setup() };
}

afterEach(cleanup);

describe("LanguageMenu button", () => {
  it("shows VN for Vietnamese and starts closed", () => {
    renderMenu("vi");

    expect(menuButton().textContent?.trim()).toBe("VN");
    expect(isMenuOpen()).toBe(false);
    expect(menuChoiceNames()).toEqual([]);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("shows EN for English", () => {
    renderMenu("en");

    expect(menuButton().textContent?.trim()).toBe("EN");
  });

  it("carries a flag picture that differs between the two languages", () => {
    renderMenu("vi");
    const vietnameseFlag = menuButton().querySelector("img, svg")?.outerHTML;
    cleanup();
    renderMenu("en");
    const englishFlag = menuButton().querySelector("img, svg")?.outerHTML;

    expect(vietnameseFlag).toBeTruthy();
    expect(englishFlag).toBeTruthy();
    expect(englishFlag).not.toBe(vietnameseFlag);
  });
});

describe("LanguageMenu choices (CM-2)", () => {
  it("offers exactly VN and EN, in that order, after a click", async () => {
    const { user } = renderMenu();

    await user.click(menuButton());

    expect(isMenuOpen()).toBe(true);
    expect(menuChoiceNames()).toEqual(["VN", "EN"]);
  });

  it("reports en and closes when EN is chosen", async () => {
    const { user, onSelectLocale } = renderMenu("vi");
    await user.click(menuButton());

    await user.click(menuChoice("EN"));

    expect(onSelectLocale).toHaveBeenCalledTimes(1);
    expect(onSelectLocale).toHaveBeenCalledWith("en");
    expect(isMenuOpen()).toBe(false);
    expect(menuChoiceNames()).toEqual([]);
  });

  it("reports vi and closes when VN is chosen", async () => {
    const { user, onSelectLocale } = renderMenu("en");
    await user.click(menuButton());

    await user.click(menuChoice("VN"));

    expect(onSelectLocale).toHaveBeenCalledTimes(1);
    expect(onSelectLocale).toHaveBeenCalledWith("vi");
    expect(isMenuOpen()).toBe(false);
  });
});

describe("LanguageMenu closing without a choice (CM-13, A-02)", () => {
  it("closes on a second click on the button", async () => {
    const { user, onSelectLocale } = renderMenu();
    await user.click(menuButton());

    await user.click(menuButton());

    expect(isMenuOpen()).toBe(false);
    expect(onSelectLocale).not.toHaveBeenCalled();
  });

  it("closes on a click outside", async () => {
    const { user, onSelectLocale } = renderMenu();
    await user.click(menuButton());

    await user.click(screen.getByText("Outside the menu"));

    expect(isMenuOpen()).toBe(false);
    expect(onSelectLocale).not.toHaveBeenCalled();
  });

  it("closes on Esc and returns the focus to the button", async () => {
    const { user, onSelectLocale } = renderMenu();
    await user.click(menuButton());

    await user.keyboard("{Escape}");

    expect(isMenuOpen()).toBe(false);
    expect(document.activeElement).toBe(menuButton());
    expect(onSelectLocale).not.toHaveBeenCalled();
  });
});

describe("LanguageMenu by keyboard (CM-8)", () => {
  it("opens with Enter, reaches EN with Tab and chooses it with Enter", async () => {
    const { user, onSelectLocale } = renderMenu("vi");
    menuButton().focus();

    await user.keyboard("{Enter}");
    expect(isMenuOpen()).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(menuChoice("VN"));
    await user.tab();
    expect(document.activeElement).toBe(menuChoice("EN"));
    await user.keyboard("{Enter}");

    expect(onSelectLocale).toHaveBeenCalledTimes(1);
    expect(onSelectLocale).toHaveBeenCalledWith("en");
    expect(isMenuOpen()).toBe(false);
  });
});
