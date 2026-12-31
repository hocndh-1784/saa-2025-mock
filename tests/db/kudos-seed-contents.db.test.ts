import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import {
  seededPrizeRows,
  seededSecretBoxes,
  seededStarLevels,
} from "../fixtures/synthetic-kudos-activity-states";
import {
  seededPublishedReceived,
  seededSpecialDay,
  seededTotals,
} from "../fixtures/synthetic-kudos-states";
import {
  connectToLocalSupabase,
  type LocalSupabaseTestClients,
} from "./support/local-supabase-test-clients";
import { countRows, readRows, type Row } from "./support/kudos-db-support";

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

const service = () => supabase.serviceRole;
// PostgREST cuts a read at max_rows (supabase/config.jsonc). A read at the cap
// may be incomplete, so a guard fails the test instead of counting a partial list.
const postgrestMaxRows = 1000;
const accountIds = (numbers: readonly number[]) => numbers.map((account) => syntheticAccountId(account));

describe("seeded kudos totals (AC-K-08, AC-K-09)", () => {
  it("seeds 40 profiles, 160 published and 2 hidden kudos, and 3 anonymous kudos with one nickname", async () => {
    expect(await countRows(service(), "profiles")).toBe(seededTotals.profiles);
    expect(await countRows(service(), "kudos", { status: "published" })).toBe(seededTotals.publishedKudos);
    expect(await countRows(service(), "kudos", { status: "hidden" })).toBe(seededTotals.hiddenKudos);

    const anonymous = await readRows(service(), "kudos", "anonymous_nickname", {
      status: "published",
      is_anonymous: true,
    });
    expect(anonymous, "anonymous published kudos").toHaveLength(seededTotals.anonymousPublishedKudos);
    expect(anonymous.filter((row) => row.anonymous_nickname !== null), "with a nickname").toHaveLength(
      seededTotals.anonymousWithNickname,
    );
  });

  it("gives each account the published received count of the fixture, and no other count", async () => {
    const received = await readRows(service(), "kudos", "receiver_id", { status: "published" });
    const actual: Record<number, number> = {};
    for (let account = 1; account <= seededTotals.profiles; account += 1) {
      const count = received.filter((row) => row.receiver_id === syntheticAccountId(account)).length;
      if (count > 0) {
        actual[account] = count;
      }
    }

    expect(actual, "published received counts per account").toEqual(seededPublishedReceived);
    expect(Object.values(actual).reduce((sum, count) => sum + count, 0)).toBe(seededTotals.publishedKudos);
  });

  it("stores each named edge-case kudos under its fixed id with the fixed sender and receiver", async () => {
    for (const kudo of Object.values(seededKudos)) {
      const rows = await readRows(service(), "kudos", "id, sender_id, receiver_id, status, is_anonymous", {
        id: kudo.id,
      });
      expect(rows, `kudos ${kudo.id}`).toEqual([
        {
          id: kudo.id,
          sender_id: kudo.sender,
          receiver_id: kudo.receiver,
          status: kudo.status,
          is_anonymous: kudo.anonymous,
        },
      ]);
    }
  });
});

describe("seeded hearts, tags and images (KB-2, KB-8, KC-9)", () => {
  it("gives each named kudos its heart count, and no one hearts their own kudos", async () => {
    const hearts = await readRows(service(), "kudo_hearts", "kudo_id, user_id, credit");
    expect(hearts.length, "the heart read is not cut at the row cap").toBeLessThan(postgrestMaxRows);
    const kudos = await readRows(service(), "kudos", "id, sender_id");
    const senderOf = new Map(kudos.map((row) => [String(row.id), String(row.sender_id)]));

    for (const kudo of Object.values(seededKudos)) {
      const count = hearts.filter((row) => row.kudo_id === kudo.id).length;
      expect(count, `hearts on kudos ${kudo.id}`).toBe(kudo.hearts);
    }
    expect(hearts.filter((row) => senderOf.get(String(row.kudo_id)) === row.user_id), "self hearts").toEqual([]);
    expect(
      hearts.filter((row) => row.kudo_id === seededKudos.topFirst.id).map((row) => row.user_id),
    ).toEqual(expect.arrayContaining(accountIds(seededKudos.topFirst.heartedBy)));
  });

  it("seeds exactly two credit-2 hearts, on the two kudos named for them, and lists the seeded special day", async () => {
    const specials = await readRows(service(), "kudo_hearts", "kudo_id", { credit: 2 });

    expect(specials).toHaveLength(seededTotals.specialDayHeartRows);
    expect(specials.map((row) => String(row.kudo_id)).sort()).toEqual(
      [seededKudos.topFirst.id, seededKudos.topThird.id].sort(),
    );
    const days = await readRows(service(), "special_days", "day");
    expect(days.map((row) => row.day), "the seeded special day is listed").toContain(seededSpecialDay.day);
  });

  it("gives every published kudos one to five hashtags, and exactly three kudos five images", async () => {
    const published = await readRows(service(), "kudos", "id", { status: "published" });
    const tags = await readRows(service(), "kudo_hashtags", "kudo_id");
    const images = await readRows(service(), "kudo_images", "kudo_id");
    const countBy = (rows: Row[]) => {
      const counts = new Map<string, number>();
      for (const row of rows) {
        counts.set(String(row.kudo_id), (counts.get(String(row.kudo_id)) ?? 0) + 1);
      }
      return counts;
    };
    expect(tags.length, "the tag read is not cut at the row cap").toBeLessThan(postgrestMaxRows);
    expect(await countRows(service(), "kudo_images"), "three five-image kudos hold 15 image rows").toBe(15);
    const tagCounts = countBy(tags);
    const imageCounts = countBy(images);

    for (const kudo of published) {
      const count = tagCounts.get(String(kudo.id)) ?? 0;
      expect(count, `hashtags of kudos ${String(kudo.id)}`).toBeGreaterThanOrEqual(1);
      expect(count, `hashtags of kudos ${String(kudo.id)}`).toBeLessThanOrEqual(5);
    }
    expect([...imageCounts.values()].filter((count) => count === 5)).toHaveLength(
      seededTotals.kudosWithFiveImages,
    );
    expect([...imageCounts.values()].every((count) => count <= 5), "no kudos has more than five images").toBe(
      true,
    );
  });

  it("gives the three five-image kudos bodies of more than five lines", async () => {
    const bodies = await readRows(service(), "kudos", "id, body_text");

    for (const kudo of [seededKudos.longBodyOne, seededKudos.longBodyTwo, seededKudos.longBodyThree]) {
      const body = bodies.find((row) => row.id === kudo.id);
      expect(String(body?.body_text ?? "").split("\n").length, `lines of kudos ${kudo.id}`).toBeGreaterThan(5);
    }
  });
});

describe("seeded star levels, prizes and boxes (KB-6, KB-17, SB-1, PF-2)", () => {
  it("seeds the star-level rows the fixture lists, twelve in all", async () => {
    const rows = await readRows(service(), "star_level_events", "profile_id, star_level");
    const actual = rows.map((row) => `${String(row.profile_id)}:${Number(row.star_level)}`).sort();
    const expected = seededStarLevels
      .map(({ account, level }) => `${syntheticAccountId(account)}:${level}`)
      .sort();

    expect(actual, "star-level rows").toEqual(expected);
    expect(rows).toHaveLength(seededTotals.starLevelRows);
  });

  it("matches each star level to the received count at 10, 20 and 50", async () => {
    const rows = await readRows(service(), "star_level_events", "profile_id, star_level");
    for (const [account, received] of Object.entries(seededPublishedReceived)) {
      const expectedLevel = received >= 50 ? 3 : received >= 20 ? 2 : received >= 10 ? 1 : 0;
      const levels = rows
        .filter((row) => row.profile_id === syntheticAccountId(Number(account)))
        .map((row) => Number(row.star_level))
        .sort();
      const expectedLevels = Array.from({ length: expectedLevel }, (_, index) => index + 1);
      expect(levels, `star levels of account ${account} with ${received} received`).toEqual(expectedLevels);
    }
  });

  it("seeds the twelve prize rows the fixture lists", async () => {
    const rows = await readRows(service(), "prize_draw_results", "profile_id, description, awarded_at");

    expect(rows).toHaveLength(seededTotals.prizeRows);
    expect(rows.map((row) => `${String(row.profile_id)}|${String(row.description)}`).sort()).toEqual(
      seededPrizeRows
        .map(({ account, description }) => `${syntheticAccountId(account)}|${description}`)
        .sort(),
    );
  });

  it("seeds six secret boxes: 3 unopened and 2 opened for the demo account, 1 unopened for one account, none for the account with no activity", async () => {
    const rows = await readRows(service(), "secret_boxes", "id, owner_id, status, badge_id, opened_at");
    const byId = (a: Row, b: Row) => String(a.id).localeCompare(String(b.id));
    const actual = rows
      .map((row) => ({ id: row.id, owner_id: row.owner_id, status: row.status, badge_id: row.badge_id }))
      .sort(byId);
    const expected = seededSecretBoxes
      .map((box) => ({ id: box.id, owner_id: syntheticAccountId(box.owner), status: box.status, badge_id: box.badgeId }))
      .sort(byId);

    expect(actual, "secret box rows").toEqual(expected);
  });
});
