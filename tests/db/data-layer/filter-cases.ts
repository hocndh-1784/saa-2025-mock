import { describe, expect, it } from "vitest";

import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import type { KudoFilters } from "../../../src/features/kudos/kudo-filters";
import { seededFilterPairs } from "../../fixtures/synthetic-kudos-named-cases";
import { publishedKudoIdsInDepartment, publishedKudoIdsWithHashtag } from "../support/data-layer-oracles";
import { viewerOne } from "../support/data-layer-viewers";
import { idsOf, walkPages } from "../support/data-layer-walk";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { signedInAs } from "../support/kudos-db-support";

const filter = (hashtagId: number | null, departmentCode: string | null): KudoFilters => ({
  hashtagId,
  departmentCode,
});
const emptyPage = { ok: true, data: { items: [], nextCursor: null } };
const hostileDepartmentValues = ["DEPT-03,status.eq.hidden", "*", "%"];

export function registerFilterCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the feed filters select one hashtag and one department, combined with AND (KB-10, A-05)", () => {
    it("a hashtag alone lists only the published kudos that carry it", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      const items = await walkPages((cursor) => getKudoFeedPage(client, filter(5, null), cursor));

      expect(idsOf(items).sort()).toEqual((await publishedKudoIdsWithHashtag(clients.serviceRole, 5)).sort());
    });

    it("a department alone lists the kudos whose receiver is in that department", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, viewerOne);

      const items = await walkPages((cursor) => getKudoFeedPage(client, filter(null, "DEPT-03"), cursor));

      expect(idsOf(items).sort()).toEqual((await publishedKudoIdsInDepartment(clients.serviceRole, "DEPT-03")).sort());
    });

    it("both filters combine with AND, not with OR", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const client = await signedInAs(clients, viewerOne);
      const tagged = await publishedKudoIdsWithHashtag(service, 1);
      const inDepartment = new Set(await publishedKudoIdsInDepartment(service, "DEPT-03"));
      const expected = tagged.filter((id) => inDepartment.has(id)).sort();
      expect(expected.length, "the seed has a kudos that matches both filters").toBeGreaterThan(0);

      const items = await walkPages((cursor) => getKudoFeedPage(client, filter(1, "DEPT-03"), cursor));

      expect(idsOf(items).sort()).toEqual(expected);
    });

    it("the seeded pair with two matches returns exactly those two kudos", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const items = await walkPages((cursor) =>
        getKudoFeedPage(client, filter(seededFilterPairs.twoMatches.hashtagId, seededFilterPairs.twoMatches.departmentCode), cursor),
      );

      expect(idsOf(items).sort()).toEqual([...seededFilterPairs.twoMatches.kudoIds].sort());
    });

    it("the seeded pair with no match gives an empty page and no error", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getKudoFeedPage(
        client,
        filter(seededFilterPairs.noMatches.hashtagId, seededFilterPairs.noMatches.departmentCode),
        null,
      );

      expect(result).toEqual(emptyPage);
    });

    it.each([
      ["an unknown hashtag id", filter(99999, null)],
      ["an unknown department code", filter(null, "DEPT-99")],
    ])("%s gives an empty page and no error", async (_label, filters) => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await getKudoFeedPage(client, filters, null)).toEqual(emptyPage);
    });

    it.each(hostileDepartmentValues)("the department value %s cannot change the query", async (code) => {
      const client = await signedInAs(getClients(), viewerOne);

      expect(await getKudoFeedPage(client, filter(null, code), null)).toEqual(emptyPage);
    });
  });
}
