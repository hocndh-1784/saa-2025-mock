// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ComingSoonProvider } from "../../lib/navigation/use-coming-soon";
import { AccountMenu } from "./account-menu";
import { isMenuOpen, menuButton, menuChoice, menuChoiceNames } from "./disclosure-menu-test-queries";

// Screen z4sCl3_Qtk (Dropdown-profile), rows A, A.1 "Profile" and A.2 "Logout".

const accountLabel = "Tài khoản";
const avatarSrc = "/placeholders/avatar-01.svg";
const comingSoon = "Sắp ra mắt";

function renderMenu(role: "user" | "admin" = "user") {
  const signOutAction = vi.fn<(formData: FormData) => void>();
  render(
    <ComingSoonProvider message={comingSoon}>
      <AccountMenu accountLabel={accountLabel} avatarSrc={avatarSrc} role={role} signOutAction={signOutAction} />
      <p>Outside the menu</p>
    </ComingSoonProvider>,
  );
  return { signOutAction, user: userEvent.setup() };
}

afterEach(cleanup);

describe("AccountMenu button", () => {
  it("is named for the account, shows the avatar and starts closed", () => {
    renderMenu();

    expect(screen.getByRole("button", { name: accountLabel })).toBe(menuButton());
    expect(menuButton().querySelector("img")?.getAttribute("src")).toContain("avatar-01.svg");
    expect(isMenuOpen()).toBe(false);
    expect(menuChoiceNames()).toEqual([]);
    expect(screen.queryByRole("button", { name: "Logout" })).toBeNull();
  });
});

describe("AccountMenu for a normal account (CM-4, CM-5)", () => {
  it("offers exactly Profile and Logout after a click on the avatar", async () => {
    const { user } = renderMenu();

    await user.click(menuButton());

    expect(isMenuOpen()).toBe(true);
    expect(menuChoiceNames()).toEqual(["Profile", "Logout"]);
    expect(screen.queryByText("Dashboard")).toBeNull();
  });

  it("closes on a second click on the avatar", async () => {
    const { user } = renderMenu();
    await user.click(menuButton());

    await user.click(menuButton());

    expect(isMenuOpen()).toBe(false);
    expect(menuChoiceNames()).toEqual([]);
  });

  it("closes on a click outside without signing out", async () => {
    const { user, signOutAction } = renderMenu();
    await user.click(menuButton());

    await user.click(screen.getByText("Outside the menu"));

    expect(isMenuOpen()).toBe(false);
    expect(signOutAction).not.toHaveBeenCalled();
  });

  it("closes on Esc and returns the focus to the avatar (CM-13)", async () => {
    const { user, signOutAction } = renderMenu();
    await user.click(menuButton());

    await user.keyboard("{Escape}");

    expect(isMenuOpen()).toBe(false);
    expect(document.activeElement).toBe(menuButton());
    expect(signOutAction).not.toHaveBeenCalled();
  });

  it("offers Profile as a link to the own profile (PF-7, Phase 13)", async () => {
    const { user } = renderMenu();

    await user.click(menuButton());

    expect(menuChoice("Profile").getAttribute("href")).toBe("/profile");
  });

  it("runs the sign-out action once when Logout is chosen, with no confirmation step (CM-6)", async () => {
    const { user, signOutAction } = renderMenu();
    await user.click(menuButton());
    const logout = menuChoice("Logout");
    expect(logout.tagName).toBe("BUTTON");

    await user.click(logout);

    await waitFor(() => expect(signOutAction).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("reaches Profile and Logout with Tab after opening with Enter (CM-8)", async () => {
    const { user } = renderMenu();
    menuButton().focus();

    await user.keyboard("{Enter}");
    await user.tab();
    expect(document.activeElement).toBe(menuChoice("Profile"));
    await user.tab();

    expect(document.activeElement).toBe(menuChoice("Logout"));
  });
});

// Screen 54rekaCHG1 (Dropdown-profile Admin), rows A.1 to A.3.
describe("AccountMenu for an admin account (CM-12, Phase 13)", () => {
  it("offers exactly Profile, Dashboard and Logout in that order", async () => {
    const { user } = renderMenu("admin");

    await user.click(menuButton());

    expect(menuChoiceNames()).toEqual(["Profile", "Dashboard", "Logout"]);
  });

  it("announces coming soon and closes when Dashboard is chosen (D-10)", async () => {
    const { user, signOutAction } = renderMenu("admin");
    await user.click(menuButton());
    expect(menuChoiceNames()).toContain("Dashboard");

    await user.click(menuChoice("Dashboard"));

    expect(screen.getByRole("status").textContent).toBe(comingSoon);
    expect(isMenuOpen()).toBe(false);
    expect(signOutAction).not.toHaveBeenCalled();
  });
});
