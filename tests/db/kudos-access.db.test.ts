import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { syntheticAccountId, userA, userB } from "../fixtures/synthetic-accounts";
import { seededAccountNumbers } from "../fixtures/synthetic-kudos-states";
import {
  kudoActivityTables,
  kudoReferenceTables,
  kudoViews,
  kudoWriteProbes,
  type KudoObject,
  type WriteProbe,
} from "./support/kudos-db-objects";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import {
  countRows,
  expectNoError,
  expectRefused,
  expectViewWriteRefused,
  readRows,
  signedInAs,
  type ErrorLike,
} from "./support/kudos-db-support";

let supabase: LocalSupabaseTestClients;

beforeAll(() => {
  supabase = connectToLocalSupabase();
});

type RefusalCheck = (error: ErrorLike, label: string) => void;

const refusedWithNoGrant: RefusalCheck = (error, label) => expectRefused(error, "42501", label);

async function expectWritesRefused(
  client: SupabaseClient,
  object: KudoObject,
  who: string,
  refusal: RefusalCheck,
): Promise<void> {
  const probe: WriteProbe = kudoWriteProbes[object];

  const inserted = await client.from(object).insert(probe.insert);
  refusal(inserted.error, `insert into ${object} by the ${who}`);

  const updated = await client.from(object).update(probe.update).eq(probe.key, probe.absent);
  refusal(updated.error, `update of ${object} by the ${who}`);

  const deleted = await client.from(object).delete().eq(probe.key, probe.absent);
  refusal(deleted.error, `delete from ${object} by the ${who}`);
}

describe("activity tables are closed to clients (AC-K-01, AC-K-02)", () => {
  it.each(kudoActivityTables)(
    "refuses a direct read of %s by a signed-in user and by the anonymous client, while its rows exist",
    async (table) => {
      const client = await signedInAs(supabase, userA);

      const signedIn = await client.from(table).select("*");
      expectRefused(signedIn.error, "42501", `direct read of ${table} by a signed-in user`);
      expect(signedIn.data, `direct read of ${table} returns no rows`).toBeNull();

      const anonymous = await supabase.anon.from(table).select("*");
      expectRefused(anonymous.error, "42501", `direct read of ${table} by the anonymous client`);

      expect(await countRows(supabase.serviceRole, table), `${table} has seeded rows`).toBeGreaterThan(0);
    },
  );
});

describe("tables and views take no direct write from a client (AC-K-02, F9.1)", () => {
  it.each([...kudoActivityTables, ...kudoReferenceTables])(
    "refuses insert, update and delete on %s by a signed-in user and by the anonymous client, and changes no row",
    async (table) => {
      const client = await signedInAs(supabase, userA);
      const before = await countRows(supabase.serviceRole, table);

      await expectWritesRefused(client, table, "signed-in user", refusedWithNoGrant);
      await expectWritesRefused(supabase.anon, table, "anonymous client", refusedWithNoGrant);

      expect(await countRows(supabase.serviceRole, table), `row count of ${table} after refused writes`).toBe(
        before,
      );
    },
  );

  // A view may be refused for a missing grant or because PostgreSQL cannot write
  // it at all, so only the write's refusal is required. The read first proves
  // that the view exists.
  it.each(kudoViews)(
    "refuses insert, update and delete on the view %s by a signed-in user and by the anonymous client",
    async (view) => {
      const client = await signedInAs(supabase, userA);
      const read = await client.from(view).select("*").limit(1);
      expectNoError(read.error, `signed-in read of ${view} before its write probes`);

      await expectWritesRefused(client, view, "signed-in user", expectViewWriteRefused);
      await expectWritesRefused(supabase.anon, view, "anonymous client", expectViewWriteRefused);
    },
  );
});

describe("another user's secret box stays out of reach (SB-7)", () => {
  it("refuses a second user's read of the owner's box and keeps the box in place", async () => {
    const client = await signedInAs(supabase, userB);
    const owner = syntheticAccountId(seededAccountNumbers.singleBoxOwner);

    const { data, error } = await client.from("secret_boxes").select("*").eq("owner_id", owner);

    expectRefused(error, "42501", "a second user reads another user's secret box");
    expect(data, "the other user's box is not returned").toBeNull();
    const boxes = await readRows(supabase.serviceRole, "secret_boxes", "id", { owner_id: owner });
    expect(boxes, "the owner's box exists").toHaveLength(1);
  });
});
