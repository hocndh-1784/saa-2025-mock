import { expect, test } from "@playwright/test";

import { syntheticAccounts, userA } from "../fixtures/synthetic-accounts";
import { seededStats } from "../fixtures/synthetic-kudos-activity-states";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededAccountNumbers, seededBadges } from "../fixtures/synthetic-kudos-states";
import { statLabels, timeOf } from "./support/kudos-board-locators";
import { ownRowAccounts, removeOwnKudos, viewer } from "./support/kudos-board-own-rows";
import { seededBodyMarker, sortableKudoTime } from "./support/kudos-board-seed-facts";
import { boxOf, rightOf } from "./support/layout-box";
import { expectComingSoonAndStay } from "./support/milestone-journey-steps";
import { hasSidewaysScroll, jumpToBottom } from "./support/page-scroll";
import {
  badgeSlot,
  badgeSlots,
  hiddenChipIn,
  insertHiddenKudo,
  kudosSection,
  openGiftOnProfile,
  openProfileAs,
  ownerInfo,
  profileCards,
  profileFactsOf,
  profileStatRow,
  profileTexts,
  type ProfileFacts,
} from "./support/profile-page-locators";
import { main, waitForHydration } from "./support/shell-locators";
import { textsOutsideThePage } from "./support/text-outside-page";

// Screen 3FoIx6ALVb. No spec in this run changes the kudos, hearts or boxes of
// account 1. The hidden rows belong to account 29, which the board tests also
// use as their viewer; a hidden kudos never reaches the board.

const pageSize = 10;
const collectedByMainDemo = ["Stay Gold", "Touch of Light"];
const statKeys = ["kudosReceived", "kudosSent", "heartsReceived", "boxesOpened", "boxesUnopened"] as const;
const noActivityAccount = syntheticAccounts[seededAccountNumbers.noActivity - 1];

let mainDemo: ProfileFacts;
let noActivity: ProfileFacts;

// One worker, in order, so each account signs in once for the whole file.
test.describe.configure({ mode: "default" });
test.use({ viewport: { width: 1440, height: 1024 } });

test.describe("own profile page", { tag: "@phase-13" }, () => {
  test.beforeAll(async () => {
    mainDemo = await profileFactsOf(seededAccountNumbers.mainDemo);
    noActivity = await profileFactsOf(seededAccountNumbers.noActivity);
  });

  test("shows the avatar, the name and the department of the signed-in person (PF-1)", async ({ page }) => {
    await openProfileAs(page, userA.email, mainDemo.fullName);
    const owner = ownerInfo(page, mainDemo.fullName);

    const avatar = owner.locator(`img[src*="${mainDemo.avatarPath}"]`);
    await expect(avatar).toBeVisible();
    expect(await avatar.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(owner.getByText(mainDemo.departmentCode, { exact: true })).toBeVisible();
  });

  test("shows six badge slots, the opened ones in colour and the others grey (PF-2)", async ({ page }) => {
    await openProfileAs(page, userA.email, mainDemo.fullName);

    await expect(main(page).getByText(profileTexts.badgesTitle, { exact: true })).toBeVisible();
    await expect(badgeSlots(page)).toHaveCount(seededBadges.length);
    for (const { name } of seededBadges) {
      const collected = String(collectedByMainDemo.includes(name));
      await expect(badgeSlot(page, name), name).toHaveAttribute("data-collected", collected);
    }
  });

  test("shows the five numbers of the board sidebar and an enabled open-gift button (PF-3, PF-4)", async ({ page }) => {
    await openProfileAs(page, userA.email, mainDemo.fullName);

    for (const key of statKeys) {
      const value = seededStats[seededAccountNumbers.mainDemo][key];
      await expect(profileStatRow(page, statLabels[key], value), key).toBeVisible();
    }
    await expect(openGiftOnProfile(page)).toBeEnabled();
  });

  test("an account with no activity sees zeros, grey badges, a disabled gift button and an empty list (PF-2, PF-3, PF-4, PF-6)", async ({
    page,
  }) => {
    await openProfileAs(page, noActivityAccount.email, noActivity.fullName);

    for (const key of statKeys) {
      await expect(profileStatRow(page, statLabels[key], 0), key).toBeVisible();
    }
    await expect(badgeSlots(page)).toHaveCount(seededBadges.length);
    for (const { name } of seededBadges) {
      await expect(badgeSlot(page, name), name).toHaveAttribute("data-collected", "false");
    }
    await expect(openGiftOnProfile(page)).toBeDisabled();
    await expect(profileCards(page)).toHaveCount(0);
    await expect(kudosSection(page).getByText(profileTexts.noKudos, { exact: true })).toBeVisible();
  });

  // Account 39 has no kudos, so no other person belongs on its page or in its data.
  test("the page serves the caller's own data only, whatever the address asks for (PF-1)", async ({ page }) => {
    const search = `?id=${mainDemo.id}&userId=${mainDemo.id}`;
    await openProfileAs(page, noActivityAccount.email, noActivity.fullName, search);

    await expect(main(page).getByText(mainDemo.fullName)).toHaveCount(0);
    const html = await (await page.request.get("/profile")).text();
    const payload = await (await page.request.get("/profile", { headers: { RSC: "1" } })).text();
    for (const [what, body] of Object.entries({ html, payload })) {
      expect(body, `the ${what} is the profile page`).toContain(noActivity.fullName);
      expect(body, `no e-mail address in the ${what}`).not.toContain("@example.test");
      const otherIds = (body.match(/00000000-0000-4000-8000-\d{12}/g) ?? []).filter((id) => id !== noActivity.id);
      expect(otherIds, `no other account id in the ${what}`).toEqual([]);
    }
  });

  test("the Kudos section has its two titles, and the filter button shows coming soon (PF-5, OQ-07)", async ({
    page,
  }) => {
    await openProfileAs(page, userA.email, mainDemo.fullName);

    await expect(main(page).getByText(profileTexts.sectionCaption, { exact: true })).toBeVisible();
    await expect(
      main(page).getByRole("heading", { level: 2, name: profileTexts.sectionTitle, exact: true }),
    ).toBeVisible();
    const filter = main(page).getByRole("button", { name: profileTexts.sentFilter });
    await waitForHydration(filter);
    await expectComingSoonAndStay(page, () => filter.click());
  });

  test("lists kudos the person sent or received, newest first, ten at a time (PF-6)", async ({ page }) => {
    await openProfileAs(page, userA.email, mainDemo.fullName);
    const cards = profileCards(page);
    await expect(cards).toHaveCount(pageSize);

    await cards.last().scrollIntoViewIfNeeded();
    await jumpToBottom(page);

    await expect(cards).toHaveCount(2 * pageSize);
    // Account 1 sends nothing anonymously, so each of its cards names it. Its own name is a link (D-18).
    await expect(cards.filter({ has: page.getByRole("link", { name: mainDemo.fullName, exact: true }) })).toHaveCount(
      2 * pageSize,
    );
    const times = (await timeOf(cards).allInnerTexts()).map(sortableKudoTime);
    expect(times).toHaveLength(2 * pageSize);
    expect(times, "every time reads HH:mm - MM/DD/YYYY").not.toContain(null);
    expect(times).toEqual([...times].sort().reverse());
    await expect(hiddenChipIn(kudosSection(page))).toHaveCount(0);
  });

  test("a received anonymous kudos shows the nickname and nothing that leads to its sender (PF-6, OQ-06)", async ({
    page,
  }) => {
    const kudo = seededKudos.anonWithNickname;
    const sender = await profileFactsOf(seededAccountNumbers.anonymousSender);
    await openProfileAs(page, userA.email, mainDemo.fullName);
    const card = profileCards(page).filter({ hasText: seededBodyMarker(kudo.id) });
    await expect(profileCards(page).first()).toBeVisible();
    await expect(async () => {
      if ((await card.count()) === 0) {
        await profileCards(page).last().scrollIntoViewIfNeeded();
        await jumpToBottom(page);
      }
      await expect(card).toHaveCount(1, { timeout: 1000 });
    }).toPass({ timeout: 20_000 });

    await expect(card.getByText(kudo.nickname ?? "", { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: kudo.nickname ?? "" })).toHaveCount(0);
    expect(await card.evaluate((element) => element.outerHTML)).not.toContain(sender.fullName);
    expect(await card.evaluate((element) => element.outerHTML)).not.toContain(sender.id);
  });

  test("a hidden kudos shows the chip to its sender and does not reach its receiver (PF-6, provisional)", async ({
    page,
  }) => {
    const { viewer: owner, receiver, hiddenSender } = ownRowAccounts;
    const written: string[] = [];
    try {
      const sentAndHidden = await insertHiddenKudo(owner, receiver);
      written.push(sentAndHidden.id);
      const receivedAndHidden = await insertHiddenKudo(hiddenSender, owner);
      written.push(receivedAndHidden.id);
      await openProfileAs(page, viewer.email, (await profileFactsOf(owner)).fullName);

      const own = profileCards(page).filter({ hasText: sentAndHidden.marker });
      await expect(own).toHaveCount(1);
      await expect(hiddenChipIn(own)).toBeVisible();
      await expect(hiddenChipIn(kudosSection(page))).toHaveCount(1);
      const html = await (await page.request.get("/profile")).text();
      expect(html).toContain(sentAndHidden.marker);
      expect(html, "a kudos hidden by moderation stays away from its receiver").not.toContain(receivedAndHidden.marker);
    } finally {
      await removeOwnKudos(written);
    }
  });

  test("fits a 375px window with every badge slot inside it", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openProfileAs(page, userA.email, mainDemo.fullName);

    await expect(badgeSlots(page)).toHaveCount(seededBadges.length);
    for (const slot of await badgeSlots(page).all()) {
      const box = await boxOf(slot);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(rightOf(box)).toBeLessThanOrEqual(375);
    }
    await jumpToBottom(page);
    expect(await hasSidewaysScroll(page)).toBe(false);
    expect(await textsOutsideThePage(page)).toEqual([]);
  });
});
