import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { createFakeKudoClient } from "./support/fake-kudo-client";
import { toggleHeart } from "./toggle-heart";

const caller = syntheticAccountId(3);
const sessionOther = syntheticAccountId(9);
const kudoId = "00000000-0000-4000-9000-000000000001";

const databaseRefusals = ["cannot_heart_own_kudo", "kudo_unavailable"];

const malformedKudoIds: Array<[string, unknown]> = [
  ["a value that is not a uuid", "not-a-uuid"],
  ["a number", 42],
  ["null", null],
];

describe("toggleHeart answers not_signed_in without a database call", () => {
  it("asks the auth server and refuses, even when the session cookie holds a user", async () => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    const result = await toggleHeart(fake.client, kudoId);

    expect(result).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});

describe("toggleHeart toggles through toggle_heart as the verified user", () => {
  it("passes the kudos id to toggle_heart, returns the new state, and never reads the session user", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      sessionUser: { id: sessionOther },
      rpc: { data: [{ hearted: true, heart_count: 4 }] },
    });

    expect(await toggleHeart(fake.client, kudoId)).toEqual({ ok: true, data: { hearted: true, heartCount: 4 } });
    expect(fake.calls.rpc.map((call) => call.name), "one call to toggle_heart").toEqual(["toggle_heart"]);
    const sent = JSON.stringify(fake.calls.rpc[0]?.args);
    expect(sent, "the kudos id is passed").toContain(kudoId);
    expect(sent, "no user id is passed as an argument").not.toContain(caller);
    expect(sent, "the session user is never passed").not.toContain(sessionOther);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
  });
});

describe("toggleHeart maps database failures", () => {
  it("maps an unexpected error to unexpected, without its message or SQLSTATE", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      rpc: { error: { message: "deadlock detected in heart_locks", code: "40P01" } },
    });

    const result = await toggleHeart(fake.client, kudoId);

    expect(result).toEqual({ ok: false, error: "unexpected" });
    expect(JSON.stringify(result)).not.toContain("heart_locks");
    expect(JSON.stringify(result)).not.toContain("40P01");
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["toggle_heart"]);
  });

  it.each(databaseRefusals)("maps the database refusal %s to its code", async (name) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { error: { message: name, code: "P0001" } } });

    expect(await toggleHeart(fake.client, kudoId)).toEqual({ ok: false, error: name });
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["toggle_heart"]);
  });
});

describe("toggleHeart refuses a malformed kudos id with invalid_input and no client call", () => {
  it.each(malformedKudoIds)("refuses %s", async (_label, value) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { data: [{ hearted: true, heart_count: 1 }] } });

    expect(await toggleHeart(fake.client, value)).toEqual({ ok: false, error: "invalid_input" });
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
  });
});
