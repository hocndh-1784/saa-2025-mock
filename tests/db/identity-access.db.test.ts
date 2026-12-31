import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import {
  admin,
  syntheticAccounts,
  userA,
  userB,
  type SyntheticAccount,
} from "../fixtures/synthetic-accounts";
import {
  connectToLocalSupabase,
  type LocalSupabaseTestClients,
} from "./support/local-supabase-test-clients";

type Row = Record<string, unknown>;
type WriteAttempt = (client: SupabaseClient) => PromiseLike<unknown>;

const publicColumns = ["avatar_path", "department_code", "full_name", "id", "title"];
const insufficientPrivilege = "42501";

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

async function signedInAs(account: SyntheticAccount): Promise<SupabaseClient> {
  const { client, signInError } = await supabase.signInOnce(account.email);
  expect(signInError, `sign-in as ${account.email}`).toBeNull();
  return client;
}

async function readProfileAsServiceRole(profileId: string): Promise<Row> {
  const { data, error } = await supabase.serviceRole
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();
  expect(error).toBeNull();
  expect(data, `profiles row ${profileId}`).not.toBeNull();
  return data as Row;
}

async function expectProfileUntouched(profileId: string, attemptWrite: () => PromiseLike<unknown>) {
  const before = await readProfileAsServiceRole(profileId);
  await attemptWrite();
  expect(await readProfileAsServiceRole(profileId)).toEqual(before);
}

function clientMadeProfile(profileId: string): Row {
  return {
    id: profileId,
    full_name: "Inserted by client",
    avatar_path: "/placeholders/avatar-01.svg",
    department_code: "DEPT-01",
    title: "Inserted by client",
    role: "admin",
    is_synthetic: true,
  };
}

describe("signed-in reads (AC-D-03)", () => {
  it("lists all 40 people through profile_public with only the public columns", async () => {
    const client = await signedInAs(userA);

    const { data, error } = await client.from("profile_public").select("*");

    expect(error).toBeNull();
    const rows = (data ?? []) as Row[];
    expect(rows.map((row) => row.id).sort()).toEqual(syntheticAccounts.map((account) => account.id).sort());
    expect(rows.filter((row) => Object.keys(row).sort().join() !== publicColumns.join())).toEqual([]);
  });

  it.each(["role", "email"])("cannot select %s through profile_public", async (hiddenColumn) => {
    const client = await signedInAs(userA);
    const visible = await client.from("profile_public").select("id").limit(1);
    expect(visible.error).toBeNull();

    const { data, error } = await client.from("profile_public").select(hiddenColumn);

    expect(error).not.toBeNull();
    expect(data).toBeNull();
  });

  it("reads only their own row from profiles", async () => {
    const client = await signedInAs(userA);

    const own = await client.from("profiles").select("*");
    const other = await client.from("profiles").select("*").eq("id", userB.id);

    expect(own.error).toBeNull();
    expect(own.data).toHaveLength(1);
    expect(own.data?.[0]).toMatchObject({ id: userA.id, role: "user" });
    expect(own.data?.[0]).not.toHaveProperty("email");
    expect(other.error).toBeNull();
    expect(other.data).toEqual([]);
  });

  it("gives the admin only their own row, with the admin role", async () => {
    const client = await signedInAs(admin);

    const { data, error } = await client.from("profiles").select("id, role");

    expect(error).toBeNull();
    expect(data).toEqual([{ id: admin.id, role: "admin" }]);
  });
});

describe("anonymous reads (AC-D-04)", () => {
  it.each(["profiles", "profile_public"])("returns no rows from %s", async (relation) => {
    const seeded = await supabase.serviceRole.from("profiles").select("id");
    expect(seeded.error).toBeNull();
    expect(seeded.data).toHaveLength(syntheticAccounts.length);

    const { data, error } = await supabase.anon.from(relation).select("*");

    expect(data ?? []).toEqual([]);
    expect([null, insufficientPrivilege]).toContain(error?.code ?? null);
  });
});

describe("client writes (AC-D-05)", () => {
  const forbiddenWrites: [string, SyntheticAccount, SyntheticAccount, WriteAttempt][] = [
    ["a user renames themselves", userA, userA, (client) =>
      client.from("profiles").update({ full_name: "Changed by client" }).eq("id", userA.id)],
    ["a user raises their own role", userA, userA, (client) =>
      client.from("profiles").update({ role: "admin" }).eq("id", userA.id)],
    ["a user deletes their own row", userA, userA, (client) =>
      client.from("profiles").delete().eq("id", userA.id)],
    ["a user renames someone else", userA, userB, (client) =>
      client.from("profiles").update({ full_name: "Changed by client" }).eq("id", userB.id)],
    ["a user deletes someone else", userA, userB, (client) =>
      client.from("profiles").delete().eq("id", userB.id)],
    ["a user renames themselves through profile_public", userA, userA, (client) =>
      client.from("profile_public").update({ full_name: "Changed by client" }).eq("id", userA.id)],
    ["the admin raises a user's role", admin, userA, (client) =>
      client.from("profiles").update({ role: "admin" }).eq("id", userA.id)],
  ];

  it.each(forbiddenWrites)("leaves the row untouched when %s", async (_label, actor, target, attemptWrite) => {
    const client = await signedInAs(actor);

    await expectProfileUntouched(target.id, () => attemptWrite(client));
  });

  // The insert reuses an existing id: a policy that lets users insert their own row
  // would then answer with a duplicate-key error (23505) instead of a permission one.
  it("refuses an insert from a signed-in user as a permission failure", async () => {
    const client = await signedInAs(userA);

    await expectProfileUntouched(userA.id, async () => {
      const { error } = await client.from("profiles").insert(clientMadeProfile(userA.id));
      expect(error?.code).toBe(insufficientPrivilege);
    });
  });

  it("refuses insert, update and delete from the anonymous client", async () => {
    await expectProfileUntouched(userA.id, async () => {
      const { error } = await supabase.anon.from("profiles").insert(clientMadeProfile(userA.id));
      expect(error?.code).toBe(insufficientPrivilege);
      await supabase.anon.from("profiles").update({ full_name: "Changed by anon" }).eq("id", userA.id);
      await supabase.anon.from("profiles").delete().eq("id", userA.id);
    });
  });
});
