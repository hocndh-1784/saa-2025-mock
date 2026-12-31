import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { loadCurrentProfile } from "../../src/features/auth/load-current-profile";
import { admin, userA, userB, type SyntheticAccount } from "../fixtures/synthetic-accounts";
import {
  connectToLocalSupabase,
  type LocalSupabaseTestClients,
} from "./support/local-supabase-test-clients";

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

async function signedInAs(account: SyntheticAccount): Promise<SupabaseClient> {
  const { client, signInError } = await supabase.signInOnce(account.email);
  expect(signInError, `sign-in as ${account.email}`).toBeNull();
  return client;
}

describe("loadCurrentProfile", () => {
  it("returns the signed-in user's id, name, avatar and role, and nothing else", async () => {
    const profile = await loadCurrentProfile(await signedInAs(userA));

    expect(Object.keys(profile ?? {}).sort()).toEqual(["avatarUrl", "fullName", "id", "role"]);
    expect(profile).toMatchObject({ id: userA.id, role: "user" });
    expect(profile?.fullName).toMatch(/^Sunner \S+ 01$/);
    expect(profile?.avatarUrl).toMatch(/^\/placeholders\/avatar-0[1-8]\.svg$/);
  });

  it("returns the admin role for the seeded admin", async () => {
    const profile = await loadCurrentProfile(await signedInAs(admin));

    expect(profile).toMatchObject({ id: admin.id, role: "admin" });
  });

  it("returns null when the client has no session", async () => {
    expect(await loadCurrentProfile(supabase.anon)).toBeNull();
  });

  // A signed-in user may edit their own auth metadata. The role must keep
  // coming from the profiles row, which no client can write.
  it("ignores an admin role that a user wrote into their own auth metadata", async () => {
    const client = await signedInAs(userB);
    const claimed = await client.auth.updateUser({ data: { role: "admin" } });
    expect(claimed.error).toBeNull();

    try {
      expect(await loadCurrentProfile(client)).toMatchObject({ id: userB.id, role: "user" });
    } finally {
      await client.auth.updateUser({ data: { role: null } });
    }
  });
});
