import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { getMyStats } from "../../../src/features/profile/my-stats-query";
import { toggleHeart } from "../../../src/features/kudos/toggle-heart";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededKudos } from "../../fixtures/synthetic-kudos-named-cases";
import { creditsOfHeart } from "../support/data-layer-oracles";
import { viewerOne, writer } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import {
  countRows,
  expectNoError,
  insertKudoAsService,
  signedInAs,
  todayInHoChiMinh,
} from "../support/kudos-db-support";

// A fresh published kudos sent by account 1 to account 6. The snapshot removes its hearts afterwards.
async function freshKudos(clients: LocalSupabaseTestClients): Promise<string> {
  return insertKudoAsService(clients.serviceRole, { sender: viewerOne.id, receiver: syntheticAccountId(6) });
}

async function heartsReceivedBy(client: SupabaseClient): Promise<number> {
  const result = await getMyStats(client);
  expect(result.ok, "my stats are served").toBe(true);
  return result.ok ? result.data.heartsReceived : Number.NaN;
}

const malformedKudosIds: unknown[] = ["not-a-uuid", 42, null];

export function registerHeartCases(getClients: () => LocalSupabaseTestClients): void {
  describe("toggling a heart (AC-K-05, KB-7, KB-8, OQ-01)", () => {
    it("on then off returns hearted and the count, on a kudos the caller did not send", async () => {
      const clients = getClients();
      const kudoId = await freshKudos(clients);
      const client = await signedInAs(clients, writer);

      expect(await toggleHeart(client, kudoId)).toEqual({ ok: true, data: { hearted: true, heartCount: 1 } });
      expect(await toggleHeart(client, kudoId)).toEqual({ ok: true, data: { hearted: false, heartCount: 0 } });
      expect(await creditsOfHeart(clients.serviceRole, kudoId, writer.id)).toEqual([]);
    });

    it("credits the sender: the sender's hearts received grow by the credit given", async () => {
      const clients = getClients();
      const kudoId = await freshKudos(clients);
      const senderClient = await signedInAs(clients, viewerOne);
      const heartClient = await signedInAs(clients, writer);
      const before = await heartsReceivedBy(senderClient);

      expect((await toggleHeart(heartClient, kudoId)).ok, "the heart is served").toBe(true);

      expect(await heartsReceivedBy(senderClient)).toBe(before + 1);
    });

    it("refuses a heart on the caller's own kudos with cannot_heart_own_kudo", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      expect(await toggleHeart(client, seededKudos.topFirst.id)).toEqual({ ok: false, error: "cannot_heart_own_kudo" });
      expect(await countRows(clients.serviceRole, "kudo_hearts", { kudo_id: seededKudos.topFirst.id, user_id: viewerOne.id })).toBe(0);
    });

    it.each([
      ["a hidden kudos", seededKudos.hiddenPlain.id],
      ["a kudos that does not exist", randomUUID()],
    ])("refuses %s with kudo_unavailable", async (_label, kudoId) => {
      const client = await signedInAs(getClients(), writer);

      expect(await toggleHeart(client, kudoId)).toEqual({ ok: false, error: "kudo_unavailable" });
    });

    it.each(malformedKudosIds)("refuses the kudos id %s with invalid_input", async (value) => {
      const client = await signedInAs(getClients(), writer);

      expect(await toggleHeart(client, value)).toEqual({ ok: false, error: "invalid_input" });
    });

    it("gives a credit of 2 on a special day and takes back exactly that 2", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const kudoId = await freshKudos(clients);
      const client = await signedInAs(clients, writer);
      const today = todayInHoChiMinh();
      const inserted = await service.from("special_days").insert({ day: today, label: "Synthetic test day" });
      expectNoError(inserted.error, "insert today as a special day (table special_days)");

      expect(await toggleHeart(client, kudoId)).toEqual({ ok: true, data: { hearted: true, heartCount: 1 } });
      expect(await creditsOfHeart(service, kudoId, writer.id)).toEqual([2]);
      const removed = await service.from("special_days").delete().eq("day", today);
      expectNoError(removed.error, "remove the test special day (table special_days)");

      expect(await toggleHeart(client, kudoId)).toEqual({ ok: true, data: { hearted: false, heartCount: 0 } });
      expect(await creditsOfHeart(service, kudoId, writer.id)).toEqual([]);
    });

    it("gives a credit of 1 on an ordinary day", async () => {
      const clients = getClients();
      const kudoId = await freshKudos(clients);
      const client = await signedInAs(clients, writer);

      expect((await toggleHeart(client, kudoId)).ok, "the heart is served").toBe(true);

      expect(await creditsOfHeart(clients.serviceRole, kudoId, writer.id)).toEqual([1]);
    });

    it("answers an anonymous reader with not_signed_in", async () => {
      const clients = getClients();

      expect(await toggleHeart(clients.anon, seededKudos.topFirst.id)).toEqual({ ok: false, error: "not_signed_in" });
    });

    it("four simultaneous toggles from one user leave no heart, over three rounds", async () => {
      const clients = getClients();
      const kudoId = await freshKudos(clients);
      const client = await signedInAs(clients, writer);

      for (let round = 1; round <= 3; round += 1) {
        const results = await Promise.all([1, 2, 3, 4].map(() => toggleHeart(client, kudoId)));
        expect(
          results.every((result) => result.ok),
          `round ${round}: every call is served`,
        ).toBe(true);
        const hearted = results.filter((result) => result.ok && result.data.hearted).length;
        expect(hearted, `round ${round}: two calls heart and two remove`).toBe(2);
        expect(await creditsOfHeart(clients.serviceRole, kudoId, writer.id), `round ${round}: no heart is left`).toEqual([]);
      }
    });
  });
}
