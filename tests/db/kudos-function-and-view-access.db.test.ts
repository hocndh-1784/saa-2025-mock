import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId, userA } from "../fixtures/synthetic-accounts";
import { seededKudos } from "../fixtures/synthetic-kudos-named-cases";
import {
  seededAccountNumbers,
  seededBadges,
  seededHashtags,
  seededSpecialDay,
} from "../fixtures/synthetic-kudos-states";
import { kudoViews } from "./support/kudos-db-objects";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import { countRows, expectNoError, expectRefused, readRows, signedInAs } from "./support/kudos-db-support";

const clientCalls: Array<[string, Record<string, unknown>]> = [
  [
    "send_kudo",
    {
      receiver: syntheticAccountId(seededAccountNumbers.nineKudosReceived),
      title: null,
      body_json: { type: "doc", content: [] },
      body_text: "Probe",
      hashtag_ids: [1],
      image_paths: [],
      is_anonymous: false,
      nickname: null,
    },
  ],
  ["toggle_heart", { kudo: seededKudos.topFirst.id }],
  ["open_secret_box", {}],
];

// Plan Access: clients execute only the three functions above. These two
// must stay closed to every client role.
const internalCalls: Array<[string, Record<string, unknown>]> = [
  ["pick_badge", { roll: 0 }],
  ["heart_credit_owner", { kudo: seededKudos.anonWithNickname.id }],
];

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

describe("functions are closed to clients except the three write paths (AC-K-02)", () => {
  it.each([...clientCalls, ...internalCalls])(
    "refuses %s to the anonymous client, which holds no execute privilege",
    async (name, args) => {
      const { error } = await supabase.anon.rpc(name, args);

      expectRefused(error, "42501", `rpc ${name} by the anonymous client`);
    },
  );

  it.each(internalCalls)("refuses %s to a signed-in user, which holds no execute privilege", async (name, args) => {
    const client = await signedInAs(supabase, userA);

    const { data, error } = await client.rpc(name, args);

    expectRefused(error, "42501", `rpc ${name} by a signed-in user`);
    expect(data).toBeNull();
  });
});

describe("views are closed to the anonymous client and open to signed-in users (AC-K-01, AC-K-08)", () => {
  it.each(kudoViews)("%s refuses the anonymous client and serves a signed-in user", async (view) => {
    const client = await signedInAs(supabase, userA);

    const anonymous = await supabase.anon.from(view).select("*").limit(1);
    expectRefused(anonymous.error, "42501", `read of ${view} by the anonymous client`);

    const signedIn = await client.from(view).select("*").limit(1);
    expectNoError(signedIn.error, `read of ${view} by a signed-in user`);
  });
});

describe("reference tables (F9.1)", () => {
  it("serves the hashtags, badges and special days to a signed-in user", async () => {
    const client = await signedInAs(supabase, userA);

    const hashtags = await client.from("hashtags").select("id, name").order("id", { ascending: true });
    expectNoError(hashtags.error, "signed-in read of hashtags");
    expect(hashtags.data).toEqual(seededHashtags.map(({ id, name }) => ({ id, name })));

    const badges = await client.from("badges").select("id, name, weight").order("id", { ascending: true });
    expectNoError(badges.error, "signed-in read of badges");
    expect(badges.data).toEqual(seededBadges.map(({ id, name, weight }) => ({ id, name, weight })));
    expect(seededBadges.reduce((sum, badge) => sum + badge.weight, 0)).toBe(100);

    const days = await client.from("special_days").select("day");
    expectNoError(days.error, "signed-in read of special_days");
    expect(days.data).toContainEqual({ day: seededSpecialDay.day });
  });

  it("refuses the anonymous client a read of hashtags while the 13 rows exist", async () => {
    const anonymous = await supabase.anon.from("hashtags").select("*");

    expectRefused(anonymous.error, "42501", "read of hashtags by the anonymous client");
    expect(await countRows(supabase.serviceRole, "hashtags")).toBe(seededHashtags.length);
    expect(await readRows(supabase.serviceRole, "badges", "id")).toHaveLength(seededBadges.length);
  });
});
