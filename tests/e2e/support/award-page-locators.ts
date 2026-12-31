import { expect, type Locator, type Page } from "@playwright/test";

import { bottomOf, boxOf } from "./layout-box";
import { waitForScrollToSettle } from "./page-scroll";
import { header, main } from "./shell-locators";

// The same contracts as tests/e2e/awards.spec.ts (D-72), shared by the
// Milestone 1 gate specs. That spec keeps its own copies.

export const awardMenuNames = [
  "Top Talent",
  "Top Project",
  "Top Project Leader",
  "Best Manager",
  "Signature 2025 - Creator",
  "MVP",
] as const;

export type AwardMenuName = (typeof awardMenuNames)[number];

export const awardBlock = (page: Page, slug: string): Locator => page.locator(`[id="${slug}"]`);

export const awardTitle = (page: Page, slug: string, title: string): Locator =>
  awardBlock(page, slug).getByRole("heading", { name: title, exact: true });

export const awardMenuEntry = (page: Page, name: AwardMenuName): Locator =>
  main(page).getByRole("link", { name, exact: true });

export async function expectOnlySelectedInAwardMenu(page: Page, selected: AwardMenuName): Promise<void> {
  for (const name of awardMenuNames) {
    const entry = awardMenuEntry(page, name);
    if (name === selected) {
      await expect(entry).toHaveAttribute("aria-current", /^(true|location)$/);
    } else {
      await expect(entry).not.toHaveAttribute("aria-current", /^(true|location|page)$/);
    }
  }
}

export async function expectAwardTitleBelowHeader(page: Page, slug: string, title: string): Promise<void> {
  const heading = awardTitle(page, slug, title);
  await expect(heading).toBeInViewport();
  await waitForScrollToSettle(page);
  const [headerBox, titleBox] = [await boxOf(header(page)), await boxOf(heading)];
  expect(titleBox.y).toBeGreaterThanOrEqual(bottomOf(headerBox));
  await expect(heading).toBeInViewport();
}
