import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { createFakeKudoClient } from "../kudos/support/fake-kudo-client";
import { openSecretBox } from "./open-secret-box";

const caller = syntheticAccountId(3);

const databaseRefusals = ["no_unopened_box"];

describe("openSecretBox answers not_signed_in without a database call", () => {
  it("asks the auth server and refuses, even when the session cookie holds a user", async () => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    const result = await openSecretBox(fake.client);

    expect(result).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.from).toEqual([]);
  });
});

describe("openSecretBox maps database failures", () => {
  it("maps an unexpected error to unexpected, without its message or SQLSTATE", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      rpc: { error: { message: "could not serialize access in secret_boxes", code: "40001" } },
    });

    const result = await openSecretBox(fake.client);

    expect(result).toEqual({ ok: false, error: "unexpected" });
    expect(JSON.stringify(result)).not.toContain("secret_boxes");
    expect(JSON.stringify(result)).not.toContain("40001");
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["open_secret_box"]);
  });

  it.each(databaseRefusals)("maps the database refusal %s to its code", async (name) => {
    const fake = createFakeKudoClient({ user: { id: caller }, rpc: { error: { message: name, code: "P0001" } } });

    expect(await openSecretBox(fake.client)).toEqual({ ok: false, error: name });
    expect(fake.calls.rpc.map((call) => call.name)).toEqual(["open_secret_box"]);
  });
});
