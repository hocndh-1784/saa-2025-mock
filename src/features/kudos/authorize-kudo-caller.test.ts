import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { authorizeKudoCaller } from "./authorize-kudo-caller";
import { createFakeKudoClient } from "./support/fake-kudo-client";

const caller = syntheticAccountId(3);
const other = syntheticAccountId(9);

type ProfilesRead = {
  select: () => ProfilesRead;
  eq: () => ProfilesRead;
  maybeSingle: () => Promise<unknown>;
};

// The fake never fails a table read, so these cases replace from() on a copy of it.
function clientWithProfilesRead(read: () => Promise<unknown>): SupabaseClient {
  const fake = createFakeKudoClient({ user: { id: caller } });
  const builder: ProfilesRead = { select: () => builder, eq: () => builder, maybeSingle: read };
  return { ...fake.client, from: () => builder } as unknown as SupabaseClient;
}

describe("authorizeKudoCaller answers not_signed_in without reading a table", () => {
  it("asks the auth server and refuses, even when the session cookie holds a user who has a profile", async () => {
    const fake = createFakeKudoClient({
      user: null,
      sessionUser: { id: caller },
      tables: { profiles: { id: caller } },
    });

    expect(await authorizeKudoCaller(fake.client)).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});

describe("authorizeKudoCaller requires the caller's own profile row", () => {
  it("answers profile_required when the verified user has no profile row", async () => {
    const fake = createFakeKudoClient({ user: { id: caller } });

    expect(await authorizeKudoCaller(fake.client)).toEqual({ ok: false, error: "profile_required" });
    expect(fake.calls.from, "only the profiles table is read").toEqual(["profiles"]);
  });

  it("answers profile_required when the row read back carries another id", async () => {
    const fake = createFakeKudoClient({ user: { id: caller }, tables: { profiles: { id: other } } });

    expect(await authorizeKudoCaller(fake.client)).toEqual({ ok: false, error: "profile_required" });
  });

  it("answers the verified id when the caller's own row is read back, never the session user's", async () => {
    const fake = createFakeKudoClient({
      user: { id: caller },
      sessionUser: { id: other },
      tables: { profiles: { id: caller } },
    });

    expect(await authorizeKudoCaller(fake.client)).toEqual({ ok: true, userId: caller });
    expect(fake.calls.from, "only the profiles table is read").toEqual(["profiles"]);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});

describe("authorizeKudoCaller fails closed when the profile read fails", () => {
  it("answers profile_required when the read returns an error, even beside the caller's row", async () => {
    const client = clientWithProfilesRead(async () => ({
      data: { id: caller },
      error: { message: "permission denied for table profiles", code: "42501" },
    }));

    const result = await authorizeKudoCaller(client);

    expect(result).toEqual({ ok: false, error: "profile_required" });
    expect(JSON.stringify(result)).not.toContain("permission denied");
    expect(JSON.stringify(result)).not.toContain("42501");
  });

  it("answers profile_required when the read throws", async () => {
    const client = clientWithProfilesRead(async () => {
      throw new Error("connection refused by profiles_host");
    });

    const result = await authorizeKudoCaller(client);

    expect(result).toEqual({ ok: false, error: "profile_required" });
    expect(JSON.stringify(result)).not.toContain("profiles_host");
  });
});
