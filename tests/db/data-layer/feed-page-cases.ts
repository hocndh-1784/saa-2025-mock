import { describe, expect, it } from "vitest";

import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { forgedCursors } from "../support/forged-cursors";
import { publishedKudoIds } from "../support/data-layer-oracles";
import { noFilters, viewerOne, writer } from "../support/data-layer-viewers";
import { expectNewestFirst, idsOf, walkPages } from "../support/data-layer-walk";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { expectNoError, newKudoRow, signedInAs } from "../support/kudos-db-support";

export function registerFeedPageCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the feed pages published kudos newest first (AC-S-07, KB-13)", () => {
    it("returns the newest ten published kudos first", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getKudoFeedPage(client, noFilters, null);

      expect(result.ok, "the first page is served").toBe(true);
      if (!result.ok) return;
      expect(result.data.items).toHaveLength(10);
      expectNewestFirst(result.data.items);
      expect(result.data.nextCursor, "a full page carries a next cursor").not.toBeNull();
    });

    it("the next cursor returns the following ten with no overlap", async () => {
      const client = await signedInAs(getClients(), viewerOne);
      const first = await getKudoFeedPage(client, noFilters, null);
      expect(first.ok, "the first page is served").toBe(true);
      if (!first.ok) return;
      expect(first.data.nextCursor, "a cursor to the second page").not.toBeNull();

      const second = await getKudoFeedPage(client, noFilters, first.data.nextCursor);

      expect(second.ok, "the second page is served").toBe(true);
      if (!second.ok) return;
      expect(second.data.items).toHaveLength(10);
      const firstIds = new Set(idsOf(first.data.items));
      expect(idsOf(second.data.items).filter((id) => firstIds.has(id)), "cards on both pages").toEqual([]);
      expectNewestFirst([...first.data.items, ...second.data.items]);
    });

    it("walking to the end lists every published kudos once, in strict order", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      const items = await walkPages((cursor) => getKudoFeedPage(client, noFilters, cursor));

      const expected = (await publishedKudoIds(clients.serviceRole)).sort();
      expect(idsOf(items).sort(), "every published kudos exactly once").toEqual(expected);
      expectNewestFirst(items);
    });

    // Two new kudos share the created_at of the tenth card, so the tie straddles
    // the boundary between page one and page two. Only the keyset on both columns keeps them.
    it("keeps rows with an equal created_at across a page boundary, each exactly once", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const client = await signedInAs(clients, viewerOne);
      const first = await getKudoFeedPage(client, noFilters, null);
      expect(first.ok, "the first page is served").toBe(true);
      if (!first.ok) return;
      const tenth = first.data.items[9];
      if (tenth === undefined) throw new Error("the first page holds fewer than ten cards");
      for (const receiverNumber of [4, 5]) {
        const row = {
          ...newKudoRow({ sender: writer.id, receiver: syntheticAccountId(receiverNumber) }),
          created_at: tenth.createdAt,
        };
        const { error } = await service.from("kudos").insert(row);
        expectNoError(error, "insert a kudos with the created_at of the tenth card (table kudos)");
      }

      const items = await walkPages((cursor) => getKudoFeedPage(client, noFilters, cursor));

      const expected = (await publishedKudoIds(service)).sort();
      expect(idsOf(items).sort(), "every published kudos exactly once, the tie included").toEqual(expected);
      expectNewestFirst(items);
    });

    it.each(forgedCursors)("refuses a cursor that is %s with invalid_input", async (_label, cursor) => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await getKudoFeedPage(client, noFilters, cursor)).toEqual({ ok: false, error: "invalid_input" });
    });
  });
}
