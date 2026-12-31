import { randomUUID } from "node:crypto";

import { expect, type Locator, type Page } from "@playwright/test";

import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { boardTexts, cardsIn } from "./kudos-board-locators";
import { localServiceRoleClient } from "./local-service-role-client";
import { openHomepageSignedInAs } from "./reuse-signed-in-session";
import { main } from "./shell-locators";

// Screen 3FoIx6ALVb. `profileTexts` quotes the text nodes of the frame. Every
// role, name and attribute the design does not give is a test-side choice of
// Phase 13, kept here so one edit changes every spec.

export const profilePath = "/profile";

export const profileTexts = {
  badgesTitle: "Bộ sưu tập icon của tôi",
  openGift: "Mở Secret Box",
  sectionCaption: "Sun* Annual Awards 2025",
  sectionTitle: "KUDOS",
  // The frame reads "Đã gửi (5)". The number is sample data.
  sentFilter: /^Đã gửi \(\d+\)$/,
  hiddenChip: "Spam",
  noKudos: boardTexts.noKudos,
} as const;

export type ProfileFacts = { id: string; fullName: string; avatarPath: string; departmentCode: string };

export async function profileFactsOf(accountNumber: number): Promise<ProfileFacts> {
  const { data, error } = await localServiceRoleClient()
    .from("profiles")
    .select("id, full_name, avatar_path, department_code")
    .eq("id", syntheticAccountId(accountNumber))
    .single();
  if (error || !data) {
    throw new Error(`Could not read the synthetic profile of account ${accountNumber}.`);
  }
  return {
    id: String(data.id),
    fullName: String(data.full_name),
    avatarPath: String(data.avatar_path),
    departmentCode: String(data.department_code),
  };
}

export const profileName = (page: Page, fullName: string) =>
  main(page).getByRole("heading", { level: 1, name: fullName, exact: true });

/** The owner info is a region named by the person's name. */
export const ownerInfo = (page: Page, fullName: string) =>
  main(page).getByRole("region", { name: fullName, exact: true });

export const badgeSlots = (page: Page) =>
  main(page).getByRole("list", { name: profileTexts.badgesTitle, exact: true }).getByRole("listitem");

/** The slot of one badge. `data-collected` says whether it is drawn in colour ("true") or grey ("false"). */
export const badgeSlot = (page: Page, badgeName: string) =>
  badgeSlots(page).filter({ has: page.getByRole("img", { name: badgeName, exact: true }) });

/** One row of the statistics, as on the board: the label and then the number, in one element. */
export const profileStatRow = (page: Page, label: string, value: number) =>
  main(page).getByText(new RegExp(`^${label}\\s*${value}$`));

export const openGiftOnProfile = (page: Page) =>
  main(page).getByRole("button", { name: profileTexts.openGift, exact: true });

export const kudosSection = (page: Page) =>
  main(page).getByRole("region", { name: profileTexts.sectionTitle, exact: true });
export const profileCards = (page: Page) => cardsIn(kudosSection(page));
export const hiddenChipIn = (scope: Locator) => scope.getByText(profileTexts.hiddenChip, { exact: true });

/** Leaves the page on the profile, signed in. Fails on the name while the screen does not exist. */
export async function openProfileAs(page: Page, email: string, fullName: string, search = ""): Promise<void> {
  await openHomepageSignedInAs(page, email);
  await page.goto(`${profilePath}${search}`);
  await expect(profileName(page, fullName)).toBeVisible();
}

/** Writes one hidden kudos with the service role. No screen of the app can hide a kudos. */
export async function insertHiddenKudo(sender: number, receiver: number): Promise<{ id: string; marker: string }> {
  const id = randomUUID();
  // The board tests sweep old rows that start with this text, so a stopped run leaves nothing for long.
  const marker = `Synthetic e2e board profile hidden ${id.slice(0, 8)}`;
  const { error } = await localServiceRoleClient()
    .from("kudos")
    .insert({
      id,
      sender_id: syntheticAccountId(sender),
      receiver_id: syntheticAccountId(receiver),
      title: null,
      body_json: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: marker }] }] },
      body_text: marker,
      is_anonymous: false,
      anonymous_nickname: null,
      status: "hidden",
      created_at: new Date().toISOString(),
    });
  if (error) {
    throw new Error(`Profile test setup could not write a hidden kudos: ${error.message}`);
  }
  return { id, marker };
}
