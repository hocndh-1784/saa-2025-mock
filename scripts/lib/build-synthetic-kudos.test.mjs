import { describe, expect, it, vi } from "vitest";

import { syntheticAccountId as fixtureAccountId } from "../../tests/fixtures/synthetic-accounts.ts";
import {
  seededPrizeRows,
  seededSecretBoxes,
  seededStarLevels,
  seededStats,
} from "../../tests/fixtures/synthetic-kudos-activity-states.ts";
import {
  seededFilterPairs,
  seededHighlightOrder,
  seededKudos,
} from "../../tests/fixtures/synthetic-kudos-named-cases.ts";
import {
  seededPublishedReceived,
  seededSpecialDay,
  seededTotals,
} from "../../tests/fixtures/synthetic-kudos-states.ts";
import { buildSyntheticAccounts } from "./build-synthetic-accounts.mjs";
import { buildSyntheticKudos, syntheticAccountId } from "./build-synthetic-kudos.mjs";

const seed = buildSyntheticKudos();
const accounts = buildSyntheticAccounts();
const published = seed.kudos.filter((kudo) => kudo.status === "published");
const publishedIds = new Set(published.map((kudo) => kudo.id));
const rowsOf = (rows, kudoId) => rows.filter((row) => row.kudo_id === kudoId);
const tagsOf = (kudoId) => rowsOf(seed.hashtags, kudoId).map((row) => row.hashtag_id);
const departmentOf = (profileId) => accounts.find((account) => account.id === profileId)?.departmentCode;
const time = (value) => (value === null ? null : Date.parse(value));

function idsWith(hashtagId, departmentCode) {
  return published
    .filter((kudo) => tagsOf(kudo.id).includes(hashtagId) && departmentOf(kudo.receiver_id) === departmentCode)
    .map((kudo) => kudo.id);
}

describe("buildSyntheticKudos", () => {
  it("uses the account ids of the fixture", () => {
    expect([1, 20, 40].map(syntheticAccountId)).toEqual([1, 20, 40].map(fixtureAccountId));
  });

  it("gives the same rows on every call without using Math.random", () => {
    const mathRandom = vi.spyOn(Math, "random");

    expect(buildSyntheticKudos()).toEqual(seed);
    expect(mathRandom).not.toHaveBeenCalled();
    mathRandom.mockRestore();
  });

  it("reaches the totals of the fixture", () => {
    const anonymous = published.filter((kudo) => kudo.is_anonymous);
    const imageCounts = [...publishedIds].map((id) => rowsOf(seed.images, id).length);

    expect(published).toHaveLength(seededTotals.publishedKudos);
    expect(seed.kudos.filter((kudo) => kudo.status === "hidden")).toHaveLength(seededTotals.hiddenKudos);
    expect(new Set(seed.kudos.map((kudo) => kudo.id)).size).toBe(seed.kudos.length);
    expect(anonymous).toHaveLength(seededTotals.anonymousPublishedKudos);
    expect(anonymous.filter((kudo) => kudo.anonymous_nickname !== null)).toHaveLength(seededTotals.anonymousWithNickname);
    expect(imageCounts.filter((count) => count === 5)).toHaveLength(seededTotals.kudosWithFiveImages);
    expect(seed.images).toHaveLength(seededTotals.kudosWithFiveImages * 5);
    expect(seed.hearts.filter((heart) => heart.credit === 2)).toHaveLength(seededTotals.specialDayHeartRows);
    expect(seed.specialDays).toEqual([seededSpecialDay]);
  });

  it("gives each account the published received count of the fixture, and no other", () => {
    const received = {};
    for (const kudo of published) {
      const account = accounts.findIndex((candidate) => candidate.id === kudo.receiver_id) + 1;
      received[account] = (received[account] ?? 0) + 1;
    }

    expect(received).toEqual(seededPublishedReceived);
  });

  it("builds each named kudos as the fixture states it", () => {
    for (const expected of Object.values(seededKudos)) {
      const kudo = seed.kudos.find((row) => row.id === expected.id);
      const hearts = rowsOf(seed.hearts, expected.id);

      expect(kudo, expected.id).toMatchObject({
        sender_id: expected.sender,
        receiver_id: expected.receiver,
        status: expected.status,
        is_anonymous: expected.anonymous,
        anonymous_nickname: expected.nickname,
      });
      expect(time(kudo.created_at), expected.id).toBe(time(expected.createdAt));
      expect(tagsOf(expected.id).sort(), expected.id).toEqual([...expected.hashtagIds].sort());
      expect(rowsOf(seed.images, expected.id), expected.id).toHaveLength(expected.images);
      expect(hearts, expected.id).toHaveLength(expected.hearts);
      expect(hearts.filter((heart) => heart.credit === 2), expected.id).toHaveLength(expected.specialHearts);
      expect(hearts.map((heart) => heart.user_id)).toEqual(
        expect.arrayContaining(expected.heartedBy.map(fixtureAccountId)),
      );
    }
  });

  it("adds up to the hand-counted stats of the fixture", () => {
    for (const [account, expected] of Object.entries(seededStats)) {
      const id = fixtureAccountId(Number(account));
      const sent = published.filter((kudo) => kudo.sender_id === id);
      const sentIds = new Set(sent.map((kudo) => kudo.id));
      const boxes = seed.boxes.filter((box) => box.owner_id === id);

      expect(
        {
          kudosReceived: published.filter((kudo) => kudo.receiver_id === id).length,
          kudosSent: sent.length,
          heartsReceived: seed.hearts.filter((heart) => sentIds.has(heart.kudo_id)).reduce((sum, heart) => sum + heart.credit, 0),
          boxesOpened: boxes.filter((box) => box.status === "opened").length,
          boxesUnopened: boxes.filter((box) => box.status === "unopened").length,
        },
        `account ${account}`,
      ).toEqual(expected);
    }
  });

  it("orders the five most hearted published kudos as the fixture does, newer first on a tie", () => {
    const heartCount = (kudo) => rowsOf(seed.hearts, kudo.id).length;
    const ordered = [...published].sort(
      (a, b) => heartCount(b) - heartCount(a) || time(b.created_at) - time(a.created_at),
    );

    expect(ordered.slice(0, 5).map((kudo) => kudo.id)).toEqual(seededHighlightOrder);
    expect(ordered[5].id, "the older kudos of the tie comes sixth").toBe(seededKudos.tieOlder.id);
    expect(heartCount(ordered[6])).toBeLessThan(heartCount(ordered[5]));
  });

  it("keeps the two filter pairs of the fixture: one with two kudos, one with none", () => {
    const { twoMatches, noMatches } = seededFilterPairs;

    expect(idsWith(twoMatches.hashtagId, twoMatches.departmentCode).sort()).toEqual([...twoMatches.kudoIds].sort());
    expect(idsWith(noMatches.hashtagId, noMatches.departmentCode)).toEqual([]);
  });

  it("gives every kudos one to five different hashtags, and hearts that nobody gives to their own kudos or twice", () => {
    const senderOf = new Map(seed.kudos.map((kudo) => [kudo.id, kudo.sender_id]));
    const heartKeys = seed.hearts.map((heart) => `${heart.kudo_id}:${heart.user_id}`);

    for (const kudo of seed.kudos) {
      const tags = tagsOf(kudo.id);
      expect(tags.length, kudo.id).toBeGreaterThanOrEqual(1);
      expect(tags.length, kudo.id).toBeLessThanOrEqual(5);
      expect(new Set(tags).size, kudo.id).toBe(tags.length);
      expect(tags.every((tag) => tag >= 1 && tag <= 13), kudo.id).toBe(true);
      expect(kudo.sender_id, kudo.id).not.toBe(kudo.receiver_id);
    }
    expect(seed.hearts.filter((heart) => senderOf.get(heart.kudo_id) === heart.user_id)).toEqual([]);
    expect(new Set(heartKeys).size).toBe(heartKeys.length);
  });

  it("keeps images off anonymous kudos, inside the sender's folder, and names in no body", () => {
    const byId = new Map(seed.kudos.map((kudo) => [kudo.id, kudo]));

    for (const image of seed.images) {
      const kudo = byId.get(image.kudo_id);
      expect(kudo.is_anonymous, image.storage_path).toBe(false);
      expect(image.storage_path.startsWith(`${kudo.sender_id}/`), image.storage_path).toBe(true);
      expect(kudo.body_text.split("\n").length, kudo.id).toBeGreaterThan(5);
    }
    for (const kudo of seed.kudos) {
      expect(accounts.some((account) => kudo.body_text.includes(account.fullName)), kudo.id).toBe(false);
    }
  });

  it("leaves the account without activity out of every row", () => {
    expect(JSON.stringify(seed)).not.toContain(fixtureAccountId(39));
  });

  it("lists the star, prize and box rows of the fixture", () => {
    expect(seed.starLevels.map((row) => [row.profile_id, row.star_level, time(row.reached_at)])).toEqual(
      seededStarLevels.map((row) => [fixtureAccountId(row.account), row.level, time(row.reachedAt)]),
    );
    expect(seed.prizes.map((row) => [row.profile_id, row.description, time(row.awarded_at)])).toEqual(
      seededPrizeRows.map((row) => [fixtureAccountId(row.account), row.description, time(row.awardedAt)]),
    );
    expect(seed.boxes.map((box) => [box.id, box.owner_id, box.status, box.badge_id, time(box.opened_at)])).toEqual(
      seededSecretBoxes.map((box) => [box.id, fixtureAccountId(box.owner), box.status, box.badgeId, time(box.openedAt)]),
    );
  });
});
