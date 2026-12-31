import { describe, expect, it } from "vitest";

import { getMyBadges } from "../../../src/features/profile/my-badges-query";
import { getMyKudosPage } from "../../../src/features/profile/my-kudos-query";
import { getMyStats } from "../../../src/features/profile/my-stats-query";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededKudos } from "../../fixtures/synthetic-kudos-named-cases";
import { seededStats } from "../../fixtures/synthetic-kudos-activity-states";
import { profileOf } from "../support/data-layer-oracles";
import { viewerOne, noActivity, writer } from "../support/data-layer-viewers";
import { expectNewestFirst, idsOf, walkPages } from "../support/data-layer-walk";
import { forgedCursors } from "../support/forged-cursors";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { insertKudoAsService, readRows, signedInAs } from "../support/kudos-db-support";

export function registerMyDataCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the signed-in user's own numbers and kudos (PF-1, PF-2, PF-3, PF-6, KB-16)", () => {
    it("my stats for account 1 match the seeded numbers", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await getMyStats(client)).toEqual({ ok: true, data: seededStats[1] });
    });

    it("my stats for account 3 match the seeded numbers", async () => {
      const client = await signedInAs(getClients(), writer);

      expect(await getMyStats(client)).toEqual({ ok: true, data: seededStats[3] });
    });

    it("my stats for account 39 are five zeros", async () => {
      const client = await signedInAs(getClients(), noActivity);

      expect(await getMyStats(client)).toEqual({ ok: true, data: seededStats[39] });
    });

    it("my badges for account 1 hold the two badges of its opened boxes", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getMyBadges(client);

      expect(result.ok, "my badges are served").toBe(true);
      if (!result.ok) return;
      expect(result.data.map((badge) => badge.badgeName).sort()).toEqual(["Stay Gold", "Touch of Light"]);
    });

    it("my badges for account 39 is empty", async () => {
      const client = await signedInAs(getClients(), noActivity);

      expect(await getMyBadges(client)).toEqual({ ok: true, data: [] });
    });

    it("a page of my kudos holds ten, newest first, with a next cursor", async () => {
      const client = await signedInAs(getClients(), writer);

      const page = await getMyKudosPage(client, null);

      expect(page.ok, "my kudos are served").toBe(true);
      if (!page.ok) return;
      expect(page.data.items).toHaveLength(10);
      expectNewestFirst(page.data.items);
      expect(page.data.nextCursor).not.toBeNull();
    });

    it("walking my kudos lists each kudos I sent or received once, with my own hidden kudos and its status", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const hiddenId = await insertKudoAsService(service, {
        sender: writer.id,
        receiver: syntheticAccountId(9),
        status: "hidden",
      });
      const client = await signedInAs(clients, writer);

      const items = await walkPages((cursor) => getMyKudosPage(client, cursor));

      const rows = await readRows(service, "kudos", "id, sender_id, receiver_id, status");
      const expected = rows
        .filter((row) => row.sender_id === writer.id || (row.receiver_id === writer.id && row.status === "published"))
        .map((row) => String(row.id))
        .sort();
      expect(idsOf(items).sort(), "sent, received and my own hidden kudos").toEqual(expected);
      expect(items.find((card) => card.id === hiddenId)?.status, "the hidden kudos keeps its status").toBe("hidden");
    });

    it("my kudos hides the sender of every received anonymous kudos, the sender's id and name included", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const sender = await profileOf(clients.serviceRole, seededKudos.anonPlainSecond.sender);

      const items = await walkPages((cursor) => getMyKudosPage(client, cursor));

      const anonymous = items.filter((card) => card.isAnonymous);
      expect(anonymous.map((card) => card.id), "the seeded anonymous kudos is in my kudos").toContain(
        seededKudos.anonPlainSecond.id,
      );
      expect(anonymous.every((card) => card.sender === null), "no anonymous card names a sender").toBe(true);
      const serialized = JSON.stringify(anonymous);
      expect(serialized, "the sender's id").not.toContain(seededKudos.anonPlainSecond.sender);
      expect(serialized, "the sender's name").not.toContain(String(sender.full_name));
    });

    it.each(forgedCursors)("refuses a cursor that is %s with invalid_input", async (_label, cursor) => {
      const client = await signedInAs(getClients(), writer);

      expect(await getMyKudosPage(client, cursor)).toEqual({ ok: false, error: "invalid_input" });
    });
  });
}
