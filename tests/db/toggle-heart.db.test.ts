import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import { seededAccountNumbers } from "../fixtures/synthetic-kudos-states";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  accountNumbered,
  countRows,
  expectNoError,
  expectRefused,
  firstRow,
  insertKudoAsService,
  readRows,
  signedInAs,
  todayInHoChiMinh,
} from "./support/kudos-db-support";

const sender = accountNumbered(30);
const hearter = accountNumbered(31);
const receiver = syntheticAccountId(38);

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

// A user with no hearts in my_stats reads as zero, whether the view returns a
// zero row or no row. The strict zero-row check for account 39 lives elsewhere.
async function heartsReceived(client: SupabaseClient): Promise<number> {
  const { data, error } = await client.from("my_stats").select("hearts_received");
  expectNoError(error, "read my_stats hearts_received");
  const row = (data ?? [])[0];
  return row ? Number(row.hearts_received) : 0;
}

async function creditOf(kudo: string, user: string): Promise<number | null> {
  const rows = await readRows(supabase.serviceRole, "kudo_hearts", "credit", { kudo_id: kudo, user_id: user });
  return rows.length === 0 ? null : Number(rows[0].credit);
}

async function insertSpecialDayForToday(): Promise<void> {
  const { error } = await supabase.serviceRole
    .from("special_days")
    .insert({ day: todayInHoChiMinh(), label: "Synthetic test day" });
  expectNoError(error, "insert today as a special day (table special_days)");
}

async function removeSpecialDayForToday(): Promise<void> {
  const { error } = await supabase.serviceRole.from("special_days").delete().eq("day", todayInHoChiMinh());
  expectNoError(error, "remove today from special_days");
}

describe("toggle_heart refuses what no one may heart (AC-K-05)", () => {
  it("refuses the sender's own kudos and stores no heart", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });
    const client = await signedInAs(supabase, sender);

    const { error } = await client.rpc("toggle_heart", { kudo });

    expect(error?.message ?? null, "toggle_heart on the sender's own kudos").toBe("cannot_heart_own_kudo");
    expect(await countRows(supabase.serviceRole, "kudo_hearts", { kudo_id: kudo })).toBe(0);
  });

  it("refuses the sender of an anonymous kudos, who may not heart it either", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, {
      sender: sender.id,
      receiver,
      anonymous: true,
      nickname: "Synthetic nick",
    });
    const client = await signedInAs(supabase, sender);

    const { error } = await client.rpc("toggle_heart", { kudo });

    expect(error?.message ?? null, "toggle_heart on the sender's own anonymous kudos").toBe("cannot_heart_own_kudo");
    expect(await countRows(supabase.serviceRole, "kudo_hearts", { kudo_id: kudo })).toBe(0);
  });

  it("refuses a hidden kudos and stores no heart", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver, status: "hidden" });
    const client = await signedInAs(supabase, hearter);

    const { error } = await client.rpc("toggle_heart", { kudo });

    expect(error?.message ?? null, "toggle_heart on a hidden kudos").toBe("kudo_unavailable");
    expect(await countRows(supabase.serviceRole, "kudo_hearts", { kudo_id: kudo })).toBe(0);
  });

  it("refuses a kudos that does not exist, the same way as a hidden one", async () => {
    const client = await signedInAs(supabase, hearter);

    const { error } = await client.rpc("toggle_heart", { kudo: randomUUID() });

    expect(error?.message ?? null, "toggle_heart on a missing kudos").toBe("kudo_unavailable");
  });

  it("refuses the anonymous client, which holds no execute privilege", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });

    const { error } = await supabase.anon.rpc("toggle_heart", { kudo });

    expectRefused(error, "42501", "toggle_heart by the anonymous client");
    expect(await countRows(supabase.serviceRole, "kudo_hearts", { kudo_id: kudo })).toBe(0);
  });
});

describe("toggle_heart adds and removes one heart (AC-K-05, KB-7)", () => {
  it("adds a heart with credit 1 on an ordinary day, then removes it on the next toggle", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });
    const client = await signedInAs(supabase, hearter);
    expect(await countRows(supabase.serviceRole, "special_days", { day: todayInHoChiMinh() })).toBe(0);

    const added = await client.rpc("toggle_heart", { kudo });
    expectNoError(added.error, "first toggle_heart");
    expect(firstRow(added.data, "toggle_heart")).toMatchObject({ hearted: true, heart_count: 1 });
    expect(await creditOf(kudo, hearter.id), "credit of an ordinary heart").toBe(1);

    const removed = await client.rpc("toggle_heart", { kudo });
    expectNoError(removed.error, "second toggle_heart");
    expect(firstRow(removed.data, "toggle_heart")).toMatchObject({ hearted: false, heart_count: 0 });
    expect(await creditOf(kudo, hearter.id), "no heart row after the second toggle").toBeNull();
  });

  it("gives credit 2 on a special day and raises the sender's hearts received by 2", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });
    const senderClient = await signedInAs(supabase, sender);
    const hearterClient = await signedInAs(supabase, hearter);
    const before = await heartsReceived(senderClient);
    await insertSpecialDayForToday();

    const added = await hearterClient.rpc("toggle_heart", { kudo });

    expectNoError(added.error, "toggle_heart on a special day");
    expect(await creditOf(kudo, hearter.id), "credit on a special day").toBe(2);
    expect(await heartsReceived(senderClient), "hearts received after a special-day heart").toBe(before + 2);
  });

  it("takes back exactly the stored credit after the special day is removed", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });
    const senderClient = await signedInAs(supabase, sender);
    const hearterClient = await signedInAs(supabase, hearter);
    const before = await heartsReceived(senderClient);
    await insertSpecialDayForToday();
    await hearterClient.rpc("toggle_heart", { kudo });
    await removeSpecialDayForToday();

    const removed = await hearterClient.rpc("toggle_heart", { kudo });

    expectNoError(removed.error, "removing a special-day heart after the day ends");
    expect(firstRow(removed.data, "toggle_heart")).toMatchObject({ hearted: false, heart_count: 0 });
    expect(await heartsReceived(senderClient), "hearts received return to the value before the heart").toBe(before);
  });

  it("serialises four simultaneous toggles in each of three rounds, so hearts alternate and none is left", async () => {
    const client = await signedInAs(supabase, hearter);

    for (let round = 1; round <= 3; round += 1) {
      const kudo = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });
      const outcomes = await Promise.all(Array.from({ length: 4 }, () => client.rpc("toggle_heart", { kudo })));

      outcomes.forEach((outcome, index) => expectNoError(outcome.error, `round ${round}, call ${index + 1}`));
      const flags = outcomes.map((outcome) => firstRow(outcome.data, "toggle_heart").hearted).sort();
      expect(flags, `round ${round}: two calls hearted and two removed`).toEqual([false, false, true, true]);
      expect(await countRows(supabase.serviceRole, "kudo_hearts", { kudo_id: kudo }), `round ${round}: no heart left`).toBe(
        0,
      );
    }
  });
});

describe("heart credit owner (OQ-01)", () => {
  it("names the kudos sender as the owner, also for an anonymous kudos", async () => {
    const plain = await insertKudoAsService(supabase.serviceRole, { sender: sender.id, receiver });

    const { data: ownOwner, error: ownError } = await supabase.serviceRole.rpc("heart_credit_owner", { kudo: plain });
    expectNoError(ownError, "heart_credit_owner for an ordinary kudos");
    expect(ownOwner).toBe(sender.id);

    const { data: anonOwner, error: anonError } = await supabase.serviceRole.rpc("heart_credit_owner", {
      kudo: seededKudos.anonWithNickname.id,
    });
    expectNoError(anonError, "heart_credit_owner for an anonymous kudos");
    expect(anonOwner).toBe(syntheticAccountId(seededAccountNumbers.anonymousSender));
  });
});
