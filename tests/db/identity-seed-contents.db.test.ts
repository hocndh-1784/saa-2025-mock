import { beforeAll, describe, expect, it } from "vitest";

import {
  admin,
  departmentCodes,
  departmentsWithProfilesCount,
  syntheticAccounts,
} from "../fixtures/synthetic-accounts";
import {
  connectToLocalSupabase,
  type LocalSupabaseTestClients,
} from "./support/local-supabase-test-clients";

type SeededProfile = {
  id: string;
  full_name: string | null;
  department_code: string;
  role: string;
  is_synthetic: boolean;
};

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

async function readSeededProfiles(): Promise<SeededProfile[]> {
  const { data, error } = await supabase.serviceRole
    .from("profiles")
    .select("id, full_name, department_code, role, is_synthetic");
  expect(error).toBeNull();
  return (data ?? []) as SeededProfile[];
}

describe("identity seed contents (AC-D-01, AC-D-02)", () => {
  it("has the 50 synthetic departments in sort order", async () => {
    const { data, error } = await supabase.serviceRole
      .from("departments")
      .select("code")
      .order("sort_order");

    expect(error).toBeNull();
    expect(((data ?? []) as { code: string }[]).map((row) => row.code)).toEqual(departmentCodes);
  });

  it("has one synthetic, named profile per fixture account id", async () => {
    const profiles = await readSeededProfiles();

    expect(profiles.map((profile) => profile.id).sort()).toEqual(
      syntheticAccounts.map((account) => account.id).sort(),
    );
    expect(profiles.filter((profile) => profile.is_synthetic !== true)).toEqual([]);
    expect(profiles.filter((profile) => !profile.full_name?.trim())).toEqual([]);
  });

  it("has exactly one admin, the fixture admin, and only users otherwise", async () => {
    const profiles = await readSeededProfiles();

    const adminIds = profiles.filter((profile) => profile.role === "admin").map((profile) => profile.id);
    const otherRoles = new Set(
      profiles.filter((profile) => profile.role !== "admin").map((profile) => profile.role),
    );

    expect(adminIds).toEqual([admin.id]);
    expect([...otherRoles]).toEqual(["user"]);
  });

  it("spreads the profiles over 8 of the seeded departments", async () => {
    const profiles = await readSeededProfiles();

    const usedCodes = [...new Set(profiles.map((profile) => profile.department_code))];

    expect(usedCodes).toHaveLength(departmentsWithProfilesCount);
    expect(usedCodes.filter((code) => !departmentCodes.includes(code))).toEqual([]);
  });

  it("has exactly the fixture auth users, each on its fixed id", async () => {
    const { data, error } = await supabase.serviceRole.auth.admin.listUsers({ page: 1, perPage: 200 });

    expect(error).toBeNull();
    const seededPairs = data.users.map((user) => `${user.email} ${user.id}`).sort();
    expect(seededPairs).toEqual(
      syntheticAccounts.map((account) => `${account.email} ${account.id}`).sort(),
    );
  });
});
