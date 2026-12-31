import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { createFakeKudoClient } from "../kudos/support/fake-kudo-client";
import { getMyDepartmentCode } from "./my-department-query";

const caller = syntheticAccountId(3);

describe("getMyDepartmentCode (PF-1)", () => {
  it("answers not_signed_in without a table read when the auth server confirms no user", async () => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    expect(await getMyDepartmentCode(fake.client)).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getSession).toBe(0);
    expect(fake.calls.from).toEqual([]);
  });

  it("answers the code of the caller's own profile row", async () => {
    const fake = createFakeKudoClient({ user: { id: caller }, tables: { profiles: [{ department_code: "CEVC1" }] } });

    expect(await getMyDepartmentCode(fake.client)).toEqual({ ok: true, data: "CEVC1" });
    expect(fake.calls.from).toEqual(["profiles"]);
  });

  it.each([
    ["the profile row is missing", []],
    ["the row has another shape", [{ department_code: null }]],
  ])("answers unexpected when %s", async (_label, rows) => {
    const fake = createFakeKudoClient({ user: { id: caller }, tables: { profiles: rows } });

    expect(await getMyDepartmentCode(fake.client)).toEqual({ ok: false, error: "unexpected" });
  });
});
