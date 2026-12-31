import { expect, type Locator, type Page } from "@playwright/test";

import { seededSecretBoxes } from "../../fixtures/synthetic-kudos-activity-states";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededAccountNumbers, seededBadges } from "../../fixtures/synthetic-kudos-states";
import { localServiceRoleClient } from "./local-service-role-client";
import { waitForHydration } from "./shell-locators";

// Screen J3-4YFIpMM. `secretBoxTexts` quotes the frame and the spec, split over
// the states as A-22 says. The box is a button named "Secret Box" and the badge
// an image named after it: test-side choices of Phase 15.

export const secretBoxTexts = {
  titleBefore: "KHÁM PHÁ SECRET BOX CỦA BẠN",
  titleAfter: "MỞ SECRET BOX THÀNH CÔNG",
  instructionBefore: "Click vào box để mở",
  instructionAfter: "Click vào box để tiếp tục mở",
} as const;

export const secretBoxDialog = (page: Page) =>
  page.getByRole("dialog", {
    name: new RegExp(`^(${secretBoxTexts.titleBefore}|${secretBoxTexts.titleAfter})$`),
  });
export const boxButton = (dialog: Locator) => dialog.getByRole("button", { name: "Secret Box", exact: true });
export const closeSecretBox = (dialog: Locator) => dialog.getByRole("button", { name: "Đóng", exact: true });
export const receivedBadge = (dialog: Locator) =>
  dialog.getByRole("img", { name: new RegExp(`^(${seededBadges.map((badge) => badge.name).join("|")})$`) });
/** Row D: the label and the two-digit count, in one element. */
export const boxCount = (dialog: Locator, count: number) =>
  dialog.getByText(new RegExp(`^Secretbox chưa mở\\s*${String(count).padStart(2, "0")}$`));

export async function openSecretBoxDialog(page: Page, giftButton: Locator): Promise<Locator> {
  await waitForHydration(giftButton);
  await giftButton.click();
  await expect(secretBoxDialog(page), "the secret box modal opens (SB-1)").toBeVisible();
  return secretBoxDialog(page);
}

const ownerNumber = seededAccountNumbers.singleBoxOwner;
const ownerId = syntheticAccountId(ownerNumber);
const seededBoxId = seededSecretBoxes.find((box) => box.owner === ownerNumber)?.id ?? "";
const unopened = { status: "unopened", badge_id: null, opened_at: null };

function requireDone(error: { message: string } | null, what: string): void {
  if (error) {
    throw new Error(`Secret box test setup could not ${what}: ${error.message}`);
  }
}

/** Leaves account 5 with this many unopened boxes and no opened one. One is the state of the seed. */
export async function resetOwnBoxes(unopenedCount: number): Promise<void> {
  if (seededBoxId === "") {
    throw new Error("The seed fixture holds no secret box of the single box owner.");
  }
  const boxes = () => localServiceRoleClient().from("secret_boxes");
  requireDone((await boxes().delete().eq("owner_id", ownerId).neq("id", seededBoxId)).error, "remove extra boxes");
  requireDone((await boxes().update(unopened).eq("id", seededBoxId)).error, "close the seeded box");
  for (let extra = 1; extra < unopenedCount; extra += 1) {
    requireDone((await boxes().insert({ owner_id: ownerId, ...unopened })).error, "add a box");
  }
}

/** Opens the box behind the back of the page, as a second tab would. */
export async function openSeededBoxElsewhere(): Promise<void> {
  const { error } = await localServiceRoleClient()
    .from("secret_boxes")
    .update({ status: "opened", badge_id: seededBadges[0].id, opened_at: new Date().toISOString() })
    .eq("id", seededBoxId);
  requireDone(error, "open the seeded box");
}

/** What the database holds for account 5: the unopened count and the names of the badges received. */
export async function storedBoxes(): Promise<{ unopened: number; badges: string[] }> {
  const { data, error } = await localServiceRoleClient()
    .from("secret_boxes")
    .select("status, badge_id")
    .eq("owner_id", ownerId);
  requireDone(error, "read the boxes");
  const rows = data ?? [];
  return {
    unopened: rows.filter((row) => row.status === "unopened").length,
    badges: rows
      .filter((row) => row.status === "opened")
      .map((row) => seededBadges.find((badge) => badge.id === Number(row.badge_id))?.name ?? "unknown badge"),
  };
}
