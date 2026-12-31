import { expect, type Locator, type Page } from "@playwright/test";

import { comingSoonVi, navItem, quickActionsButton, toast, waitForHydration } from "./shell-locators";

// Screen b1Filzi9i6. A dialog named by the title of the frame is a test-side choice of Phase 14.

export const rulesTitle = "Thể lệ";

export const rulesDialog = (page: Page) => page.getByRole("dialog", { name: rulesTitle, exact: true });
export const closeRulesButton = (dialog: Locator) => dialog.getByRole("button", { name: "Đóng", exact: true });

/** Opens the panel from the floating button (RL-1). The address stays and no coming-soon toast shows. */
export async function openRulesPanel(page: Page): Promise<Locator> {
  const addressBefore = page.url();
  await waitForHydration(quickActionsButton(page));
  await quickActionsButton(page).click();
  await navItem(page.locator("body"), rulesTitle).click();
  await expect(rulesDialog(page), "the rules panel opens (RL-1)").toBeVisible();
  expect(page.url()).toBe(addressBefore);
  expect(await toast(page, comingSoonVi).count(), "no coming-soon toast with the panel").toBe(0);
  return rulesDialog(page);
}
