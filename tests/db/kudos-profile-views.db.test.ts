import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import {
  seededPrizeTenNewestAccounts,
  seededStarLevelTenNewest,
  seededStats,
} from "../fixtures/synthetic-kudos-activity-states";
import { seededAccountNumbers, seededTotals } from "../fixtures/synthetic-kudos-states";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import {
  connectToLocalSupabase,
  type LocalSupabaseTestClients,
} from "./support/local-supabase-test-clients";
import { accountNumbered, expectNoError, firstRow, signedInAs } from "./support/kudos-db-support";

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

async function statsOf(client: SupabaseClient) {
  const { data, error } = await client.from("my_stats").select("*");
  expectNoError(error, "read my_stats");
  return firstRow(data, "my_stats");
}

function expectedStatsRow(accountNumber: number) {
  const stats = seededStats[accountNumber];
  expect(stats, `the fixture has the stats of account ${accountNumber}`).toBeDefined();
  return {
    kudos_received: stats?.kudosReceived,
    kudos_sent: stats?.kudosSent,
    hearts_received: stats?.heartsReceived,
    boxes_opened: stats?.boxesOpened,
    boxes_unopened: stats?.boxesUnopened,
  };
}

describe("my_stats matches hand-counted seed values (KB-16, PF-3)", () => {
  it("gives the demo account 50 received, 12 sent, 32 hearts credited, 2 opened and 3 unopened boxes", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.mainDemo));

    expect(await statsOf(client)).toMatchObject(expectedStatsRow(seededAccountNumbers.mainDemo));
  });

  it("gives the 10-to-19 account 14 received, 4 sent, 3 hearts and no boxes", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.midTenStars));

    expect(await statsOf(client)).toMatchObject(expectedStatsRow(seededAccountNumbers.midTenStars));
  });

  it("gives the account with no activity one row of zeros", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.noActivity));
    const { data, error } = await client.from("my_stats").select("*");

    expectNoError(error, "read my_stats for the account with no activity");
    expect(data, "exactly one row").toEqual([expectedStatsRow(seededAccountNumbers.noActivity)]);
  });
});

describe("my_badges and profile_stars (PF-2, KB-6)", () => {
  it("lists the badges the demo account has opened, and none for the account with no boxes", async () => {
    const demo = await signedInAs(supabase, accountNumbered(seededAccountNumbers.mainDemo));
    const empty = await signedInAs(supabase, accountNumbered(seededAccountNumbers.noActivity));

    const demoBadges = await demo.from("my_badges").select("badge_name");
    const emptyBadges = await empty.from("my_badges").select("badge_name");

    expectNoError(demoBadges.error, "read my_badges for the demo account");
    expectNoError(emptyBadges.error, "read my_badges for the account with no boxes");
    expect((demoBadges.data ?? []).map((row) => row.badge_name).sort()).toEqual(["Stay Gold", "Touch of Light"]);
    expect(emptyBadges.data).toEqual([]);
  });

  it("gives one star row per profile, with the level from the received count at 9, 10, 20 and 50", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.mainDemo));
    const expected: Array<[number, number, number]> = [
      [1, 3, 50],
      [2, 2, 20],
      [6, 1, 10],
      [12, 0, 3],
      [13, 0, 2],
      [37, 0, 9],
      [39, 0, 0],
    ];

    const { data, error } = await client.from("profile_stars").select("profile_id, star_level, received_count");

    expectNoError(error, "read profile_stars");
    const rows = data ?? [];
    expect(rows, "one row per profile").toHaveLength(seededTotals.profiles);
    for (const [account, level, received] of expected) {
      const row = rows.find((candidate) => candidate.profile_id === syntheticAccountId(account));
      expect(row, `star row of account ${account}`).toMatchObject({ star_level: level, received_count: received });
    }
  });
});

describe("sidebar lists read the newest rows first (KB-17, KB-18)", () => {
  it("lists the ten newest prize recipients and leaves out the two oldest", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.mainDemo));

    const { data, error } = await client
      .from("latest_prize_recipients")
      .select("profile_id")
      .order("awarded_at", { ascending: false })
      .limit(10);

    expectNoError(error, "read latest_prize_recipients");
    expect((data ?? []).map((row) => row.profile_id)).toEqual(
      seededPrizeTenNewestAccounts.map((account) => syntheticAccountId(account)),
    );
  });

  it("lists the ten newest star-level changes, newest first, and leaves out the two oldest", async () => {
    const client = await signedInAs(supabase, accountNumbered(seededAccountNumbers.mainDemo));

    const { data, error } = await client
      .from("latest_star_level_changes")
      .select("profile_id, star_level")
      .order("reached_at", { ascending: false })
      .limit(10);

    expectNoError(error, "read latest_star_level_changes");
    expect((data ?? []).map((row) => [row.profile_id, row.star_level])).toEqual(
      seededStarLevelTenNewest.map(([account, level]) => [syntheticAccountId(account), level]),
    );
  });
});
