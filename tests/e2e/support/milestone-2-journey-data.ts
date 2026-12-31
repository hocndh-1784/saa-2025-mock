import { expect, type Locator, type Page } from "@playwright/test";

import { syntheticAccountId, syntheticAccounts } from "../../fixtures/synthetic-accounts";
import { seededBadges } from "../../fixtures/synthetic-kudos-states";
import { syntheticMarkerPrefix } from "./kudo-compose-locators";
import { feedCards } from "./kudos-board-locators";
import { localServiceRoleClient } from "./local-service-role-client";
import { profilePath } from "./profile-page-locators";
import { accountButton, choicesIn, openMenu } from "./shell-locators";

// The people and the secret box of the Milestone 2 journey. The seed gives
// account 16 no box and no kudos received, and no other spec signs it in or
// writes for it. Nothing in the app creates a box (OQ-03), so the test does.

export const journeyAccounts = { visitor: 16, colleague: 17 } as const;
export const visitorAccount = syntheticAccounts[journeyAccounts.visitor - 1];

const visitorId = syntheticAccountId(journeyAccounts.visitor);

function requireDone(error: { message: string } | null, what: string): void {
  if (error) {
    throw new Error(`Milestone 2 journey setup could not ${what}: ${error.message}`);
  }
}

export async function removeVisitorBoxes(): Promise<void> {
  const { error } = await localServiceRoleClient().from("secret_boxes").delete().eq("owner_id", visitorId);
  requireDone(error, "remove the boxes of the visitor");
}

export async function giveVisitorOneBox(): Promise<void> {
  await removeVisitorBoxes();
  const { error } = await localServiceRoleClient()
    .from("secret_boxes")
    .insert({ owner_id: visitorId, status: "unopened", badge_id: null, opened_at: null });
  requireDone(error, "add a box");
}

/** Names of the badges the database gave the visitor. */
export async function visitorBadges(): Promise<string[]> {
  const { data, error } = await localServiceRoleClient()
    .from("secret_boxes")
    .select("badge_id")
    .eq("owner_id", visitorId)
    .eq("status", "opened");
  requireDone(error, "read the boxes");
  return (data ?? []).map(
    (row) => seededBadges.find((badge) => badge.id === Number(row.badge_id))?.name ?? "unknown badge",
  );
}

/** The number at the end of a statistics row. The labels hold no digit. */
export async function numberIn(row: Locator): Promise<number> {
  await expect(row).toBeVisible();
  return Number((await row.innerText()).replace(/\D/g, ""));
}

/** True when no card stands before the new one, apart from rows that running tests wrote. */
export async function isFirstAmongSeededCards(page: Page, marker: string): Promise<boolean> {
  const texts = await feedCards(page).allInnerTexts();
  const position = texts.findIndex((text) => text.includes(marker));
  return position >= 0 && texts.slice(0, position).every((text) => text.includes(syntheticMarkerPrefix));
}

/** A client-side navigation, so a page kept by the router would show its old numbers. */
export async function openProfileFromMenu(page: Page): Promise<void> {
  const panel = await openMenu(accountButton(page));
  await choicesIn(panel).filter({ hasText: "Profile" }).click();
  await expect(page).toHaveURL((url) => url.pathname === profilePath);
}
