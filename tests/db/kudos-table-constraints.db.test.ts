import { beforeAll, describe, it } from "vitest";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { isolateKudosState } from "./support/kudos-db-snapshot";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  expectNoError,
  expectRefused,
  insertKudoAsService,
  newKudoRow,
} from "./support/kudos-db-support";

const sender = syntheticAccountId(30);
const receiver = syntheticAccountId(31);
const otherReceiver = syntheticAccountId(32);
const starReceiver = syntheticAccountId(38);

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

isolateKudosState(() => supabase.serviceRole);

// Each refused row is written through the service role, so a constraint that is
// missing would let the row in. The test then fails on the SQLSTATE and the
// isolation removes the row afterwards.
describe("table constraints refuse rows the plan forbids (KC-11, AC-K-03, AC-K-04)", () => {
  it("refuses a kudos whose sender is its receiver (check, 23514)", async () => {
    const { error } = await supabase.serviceRole.from("kudos").insert(newKudoRow({ sender, receiver: sender }));

    expectRefused(error, "23514", "kudos with sender equal to receiver");
  });

  it.each([0, 3])("refuses a heart with credit %i (check, 23514)", async (credit) => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender, receiver: otherReceiver });

    const { error } = await supabase.serviceRole.from("kudo_hearts").insert({ kudo_id: kudo, user_id: receiver, credit });

    expectRefused(error, "23514", `heart with credit ${credit}`);
  });

  it("refuses an image at position 5, above the fifth slot (check, 23514)", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender, receiver: otherReceiver });

    const { error } = await supabase.serviceRole
      .from("kudo_images")
      .insert({ kudo_id: kudo, position: 5, storage_path: `${sender}/over.png` });

    expectRefused(error, "23514", "image at position 5");
  });

  it("refuses a second image at the same position of one kudos (unique, 23505)", async () => {
    const kudo = await insertKudoAsService(supabase.serviceRole, { sender, receiver: otherReceiver });
    const first = await supabase.serviceRole
      .from("kudo_images")
      .insert({ kudo_id: kudo, position: 0, storage_path: `${sender}/first.png` });
    expectNoError(first.error, "first image at position 0");

    const second = await supabase.serviceRole
      .from("kudo_images")
      .insert({ kudo_id: kudo, position: 0, storage_path: `${sender}/second.png` });

    expectRefused(second.error, "23505", "second image at position 0");
  });

  it("refuses a second star-level row of the same level for one profile (unique, 23505)", async () => {
    const reachedAt = new Date().toISOString();
    const first = await supabase.serviceRole
      .from("star_level_events")
      .insert({ profile_id: starReceiver, star_level: 1, reached_at: reachedAt });
    expectNoError(first.error, "first level-1 row for the profile");

    const second = await supabase.serviceRole
      .from("star_level_events")
      .insert({ profile_id: starReceiver, star_level: 1, reached_at: reachedAt });

    expectRefused(second.error, "23505", "second level-1 row for the same profile");
  });
});
