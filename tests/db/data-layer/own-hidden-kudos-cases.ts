import { describe, expect, it } from "vitest";

import { getHighlightKudos } from "../../../src/features/kudos/highlight-queries";
import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import { getMyKudosPage } from "../../../src/features/profile/my-kudos-query";
import { getSpotlight } from "../../../src/features/spotlight/spotlight-query";
import { syntheticAccountId, sunnerCount } from "../../fixtures/synthetic-accounts";
import { publishedKudoIds } from "../support/data-layer-oracles";
import { noFilters, writer } from "../support/data-layer-viewers";
import { idsOf, walkPages } from "../support/data-layer-walk";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { expectNoError, insertKudoAsService, signedInAs } from "../support/kudos-db-support";

// Accounts that can heart the writer's hidden kudos: everyone except the writer, the sender.
const heartCandidates = Array.from({ length: sunnerCount + 1 }, (_, index) => index + 1).filter(
  (account) => account !== 3,
);

// The writer's own hidden kudos is visible to the writer through the view, so only the data layer can hide it.
export function registerOwnHiddenKudosCases(getClients: () => LocalSupabaseTestClients): void {
  describe("a hidden kudos of the viewer's own stays off the public surfaces (KB-23, AC-S-08, AC-S-07)", () => {
    it("stays off the highlight, the feed and the spotlight, and out of the totals, even with more hearts", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const client = await signedInAs(clients, writer);
      const before = await getHighlightKudos(client, noFilters);
      expect(before.ok, "the highlight is served before the insert").toBe(true);
      if (!before.ok) return;
      const needed = (before.data[4]?.heartCount ?? 0) + 1;
      if (needed > heartCandidates.length) {
        throw new Error(`the seed needs ${needed} heart accounts, only ${heartCandidates.length} exist`);
      }
      const hiddenId = await insertKudoAsService(service, {
        sender: writer.id,
        receiver: syntheticAccountId(6),
        status: "hidden",
      });
      const hearts = heartCandidates
        .slice(0, needed)
        .map((account) => ({ kudo_id: hiddenId, user_id: syntheticAccountId(account), credit: 1 }));
      const inserted = await service.from("kudo_hearts").insert(hearts);
      expectNoError(inserted.error, "insert hearts from other accounts (table kudo_hearts)");

      const highlight = await getHighlightKudos(client, noFilters);
      expect(highlight.ok, "the highlight is served").toBe(true);
      if (!highlight.ok) return;
      expect(idsOf(highlight.data), "absent from the highlight").not.toContain(hiddenId);

      const walked = await walkPages((cursor) => getKudoFeedPage(client, noFilters, cursor));
      expect(idsOf(walked), "absent from the feed walk").not.toContain(hiddenId);

      const spotlight = await getSpotlight(client);
      expect(spotlight.ok, "the spotlight is served").toBe(true);
      if (!spotlight.ok) return;
      expect(spotlight.data.receivers.map((entry) => entry.kudoId), "absent from the spotlight").not.toContain(hiddenId);
      expect(spotlight.data.total, "the total counts published kudos only").toBe(
        (await publishedKudoIds(service)).length,
      );
    });

    it("shows the viewer's own hidden kudos in my kudos, with its hidden status", async () => {
      const clients = getClients();
      const hiddenId = await insertKudoAsService(clients.serviceRole, {
        sender: writer.id,
        receiver: syntheticAccountId(6),
        status: "hidden",
      });
      const client = await signedInAs(clients, writer);

      const items = await walkPages((cursor) => getMyKudosPage(client, cursor));

      expect(items.find((card) => card.id === hiddenId)?.status, "the hidden kudos is in my kudos").toBe("hidden");
    });
  });
}
