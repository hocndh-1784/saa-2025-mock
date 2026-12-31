import { expect, type Locator, type Page } from "@playwright/test";

export const logoName = "Sun* Annual Awards 2025";
export const headerLinkNames = ["About SAA 2025", "Awards Information", "Sun* Kudos"] as const;
export const footerLinkNames = [...headerLinkNames, "Tiêu chuẩn chung"] as const;
export const copyrightVi = "Bản quyền thuộc về Sun* © 2025";
export const comingSoonVi = "Sắp ra mắt";
export const comingSoonEn = "Coming soon";
export const provisionalNoticeText = /provisional page/i;

// The design draws these controls as icons only. The names are a test-side
// choice recorded as D-66, kept here so one edit changes every spec.
export const iconButtonNames = {
  vi: { notifications: "Thông báo", account: "Tài khoản", quickActions: "Thao tác nhanh" },
  en: { notifications: "Notifications", account: "Account", quickActions: "Quick actions" },
} as const;
export const closeQuickActionsName = "Hủy";

export const header = (page: Page) => page.getByRole("banner");
export const footer = (page: Page) => page.getByRole("contentinfo");
export const main = (page: Page) => page.getByRole("main");

/** A navigation entry may be a link or, while its screen does not exist, a button. */
export function navItem(scope: Locator, name: string): Locator {
  return scope.getByRole("link", { name, exact: true }).or(scope.getByRole("button", { name, exact: true }));
}

export const logoLink = (page: Page) => header(page).getByRole("link", { name: logoName, exact: true });

export const bellButton = (page: Page, locale: "vi" | "en" = "vi") =>
  header(page).getByRole("button", { name: iconButtonNames[locale].notifications, exact: true });

export const languageButton = (page: Page) =>
  header(page)
    .locator("button[aria-expanded]")
    .filter({ hasText: /^\s*(VN|EN)\s*$/ });

export const accountButton = (page: Page, locale: "vi" | "en" = "vi") =>
  header(page).getByRole("button", { name: iconButtonNames[locale].account, exact: true });

export const quickActionsButton = (page: Page, locale: "vi" | "en" = "vi") =>
  page.getByRole("button", { name: iconButtonNames[locale].quickActions, exact: true });

export const toast = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

export const kudosPromoBlock = (page: Page) =>
  main(page)
    .locator("section")
    .filter({ hasText: "Phong trào ghi nhận" })
    .last();

export const kudosBoardHeading = "Hệ thống ghi nhận lời cảm ơn";
export const composeModalName = "Gửi lời cám ơn và ghi nhận đến đồng đội";

/** A destination that leads to the Sun* Kudos board (KB-1): the path, the board heading, and no coming-soon toast. */
export async function expectArrivalOnKudosBoard(page: Page): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === "/kudos");
  await expect(main(page).getByRole("heading", { level: 1, name: kudosBoardHeading, exact: true })).toBeVisible();
  expect(await toast(page, comingSoonVi).count(), "no coming-soon toast on the way to the board").toBe(0);
}

/** A destination that opens the compose modal (KC-1): the dialog shows, the address stays, and no coming-soon toast. */
export async function expectComposeModalOpen(page: Page, addressBefore: string): Promise<void> {
  await expect(page.getByRole("dialog", { name: composeModalName })).toBeVisible();
  expect(page.url(), "the compose modal opens without a change of address").toBe(addressBefore);
  expect(await toast(page, comingSoonVi).count(), "no coming-soon toast with the compose modal").toBe(0);
}

/**
 * A click on a server-rendered button does nothing until React has attached
 * to it. React marks an attached element with a `__reactProps$…` key; no
 * public signal exists for it.
 */
export async function waitForHydration(target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  await expect
    .poll(() => target.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps$"))))
    .toBe(true);
}

export async function panelOf(trigger: Locator): Promise<Locator> {
  await expect(trigger, "a menu button names its panel with aria-controls").toHaveAttribute("aria-controls", /\S/);
  const panelId = (await trigger.getAttribute("aria-controls")) ?? "";
  return trigger.page().locator(`[id="${panelId}"]`);
}

export const choicesIn = (panel: Locator) => panel.locator("a[href], button");

export async function openMenu(trigger: Locator): Promise<Locator> {
  await waitForHydration(trigger);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const panel = await panelOf(trigger);
  await expect(panel).toBeVisible();
  return panel;
}

export async function expectMenuClosed(trigger: Locator, panel: Locator): Promise<void> {
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
}

/** Presses Tab until the target holds the focus, a few stops at most. */
export async function tabTo(page: Page, target: Locator, maxStops = 3): Promise<void> {
  await expect(target).toBeVisible();
  for (let stop = 0; stop < maxStops; stop += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) {
      return;
    }
  }
  await expect(target).toBeFocused();
}

export async function expectFocusRing(target: Locator): Promise<void> {
  await expect(target).toBeFocused();
  const ring = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outline: style.outlineStyle !== "none" && style.outlineWidth !== "0px",
      shadow: style.boxShadow !== "none",
    };
  });
  expect(ring.outline || ring.shadow, "a focused control shows an outline or a shadow ring").toBe(true);
}
