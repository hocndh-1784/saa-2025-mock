import { beforeAll, describe, expect, it } from "vitest";

import { userA, userB } from "../fixtures/synthetic-accounts";
import { seededAccountNumbers, seededBadges } from "../fixtures/synthetic-kudos-states";
import { isolateKudosState, restoreSecretBoxRows } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  accountNumbered,
  countRows,
  expectNoError,
  firstRow,
  readRows,
  signedInAs,
} from "./support/kudos-db-support";

const badgeNames = seededBadges.map((badge) => badge.name);
const badgeIdOf = (name: string) => seededBadges.find((badge) => badge.name === name)?.id;

// Boundaries of the weights 30, 25, 10, 5, 20, 10 (SB-4). Each band starts at
// its own roll, so a `<=` in place of `<` moves a boundary value into the band
// below it. pick_badge is called through the service role, and its return is
// accepted as the badge name or the badge id (open question on the return type).
const rollCases: Array<[number, string]> = [
  [0, "Stay Gold"],
  [29.999, "Stay Gold"],
  [30, "Flow to Horizon"],
  [54.999, "Flow to Horizon"],
  [55, "Beyond the Boundary"],
  [64.999, "Beyond the Boundary"],
  [65, "Root Further"],
  [69.999, "Root Further"],
  [70, "Touch of Light"],
  [89.999, "Touch of Light"],
  [90, "Revival"],
  [99.999, "Revival"],
];

const concurrentCalls = 6;
const concurrentRounds = 3;

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

async function unopenedBoxIds(owner: string): Promise<string[]> {
  const rows = await readRows(supabase.serviceRole, "secret_boxes", "id", { owner_id: owner, status: "unopened" });
  return rows.map((row) => String(row.id));
}

describe("pick_badge maps a roll to its badge (AC-K-06, SB-4)", () => {
  it.each(rollCases)("roll %s gives %s, as the badge name or its id", async (roll, name) => {
    const { data, error } = await supabase.serviceRole.rpc("pick_badge", { roll });

    expectNoError(error, `pick_badge(${roll})`);
    expect([name, badgeIdOf(name)], `pick_badge(${roll})`).toContain(data);
  });
});

describe("open_secret_box opens one box of the caller (SB-2, SB-7, AC-K-07)", () => {
  it("opens one unopened box, returns its badge and the boxes left, and stores the open", async () => {
    const client = await signedInAs(supabase, userA);
    const owner = userA.id;
    const unopenedBefore = await unopenedBoxIds(owner);
    expect(unopenedBefore, "the demo account starts with 3 unopened boxes").toHaveLength(3);

    const { data, error } = await client.rpc("open_secret_box");

    expectNoError(error, "open_secret_box for the demo account");
    const row = firstRow(data, "open_secret_box");
    expect(badgeNames, "the badge is one of the six badges").toContain(row.badge_name);
    expect(Number(row.boxes_left), "boxes left after one open").toBe(2);
    expect(await unopenedBoxIds(owner), "unopened boxes after one open").toHaveLength(2);

    const [opened] = (
      await readRows(supabase.serviceRole, "secret_boxes", "id, badge_id, opened_at", { owner_id: owner, status: "opened" })
    ).filter((box) => unopenedBefore.includes(String(box.id)));
    expect(opened, "the box that was opened is recorded as opened").toBeDefined();
    expect(Number(opened?.badge_id), "the stored badge is the returned badge").toBe(badgeIdOf(String(row.badge_name)));
    expect(opened?.opened_at, "the stored open has a time").not.toBeNull();

    const badges = await client.from("my_badges").select("badge_name");
    expectNoError(badges.error, "my_badges after the open");
    expect((badges.data ?? []).map((item) => item.badge_name), "my_badges lists the new badge").toContain(
      row.badge_name,
    );
    expect(badges.data, "my_badges lists three opened boxes").toHaveLength(3);
  });

  it("refuses a user with no unopened box and leaves another user's box untouched", async () => {
    const client = await signedInAs(supabase, userB);
    const owner = accountNumbered(seededAccountNumbers.singleBoxOwner).id;

    const { error } = await client.rpc("open_secret_box");

    expect(error?.message ?? null, "open_secret_box without an unopened box of the caller").toBe("no_unopened_box");
    expect(await unopenedBoxIds(owner), "the other user's single box stays unopened").toHaveLength(1);
  });

  it("lets exactly one of six simultaneous opens succeed when one box is left, and never goes below zero", async () => {
    const account = accountNumbered(seededAccountNumbers.singleBoxOwner);
    const client = await signedInAs(supabase, account);
    const boxesBefore = await readRows(supabase.serviceRole, "secret_boxes", "id, owner_id, status, badge_id, opened_at");

    for (let round = 1; round <= concurrentRounds; round += 1) {
      const outcomes = await Promise.all(Array.from({ length: concurrentCalls }, () => client.rpc("open_secret_box")));
      const opened = outcomes
        .filter((outcome) => outcome.error === null)
        .map((outcome) => firstRow(outcome.data, "open_secret_box"));
      const refused = outcomes.filter((outcome) => outcome.error !== null).map((outcome) => outcome.error?.message);

      expect(opened, `round ${round}: exactly one open succeeds`).toHaveLength(1);
      expect(refused, `round ${round}: the other opens are refused as no_unopened_box`).toEqual(
        Array.from({ length: concurrentCalls - 1 }, () => "no_unopened_box"),
      );
      expect(badgeNames, `round ${round}: the badge is one of the six`).toContain(opened[0]?.badge_name);
      expect(await unopenedBoxIds(account.id), `round ${round}: no unopened box is left`).toHaveLength(0);
      await restoreSecretBoxRows(supabase.serviceRole, boxesBefore);
    }
    expect(await countRows(supabase.serviceRole, "secret_boxes", { owner_id: account.id }), "box count is unchanged").toBe(
      boxesBefore.filter((box) => box.owner_id === account.id).length,
    );
  });
});
