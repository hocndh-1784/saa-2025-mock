import { describe, expect, it } from "vitest";

import { getHighlightKudos } from "../../../src/features/kudos/highlight-queries";
import { seededFilterPairs, seededHighlightOrder, seededKudos } from "../../fixtures/synthetic-kudos-named-cases";
import { noFilters, viewerOne } from "../support/data-layer-viewers";
import { idsOf } from "../support/data-layer-walk";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { signedInAs } from "../support/kudos-db-support";

export function registerHighlightCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the highlight shows up to five most hearted published kudos (AC-S-08, KB-2, A-06)", () => {
    it("shows the five most hearted kudos, newer first on the seeded tie", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getHighlightKudos(client, noFilters);

      expect(result.ok, "the highlight is served").toBe(true);
      if (!result.ok) return;
      expect(idsOf(result.data)).toEqual(seededHighlightOrder);
    });

    it("never shows a hidden kudos, even the one with the most hearts", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getHighlightKudos(client, { hashtagId: 2, departmentCode: null });

      expect(result.ok, "the highlight is served").toBe(true);
      if (!result.ok) return;
      expect(idsOf(result.data), "the hidden kudos with eleven hearts").not.toContain(seededKudos.hiddenMostHearts.id);
      expect(idsOf(result.data), "a published kudos with the same hashtag").toContain(seededKudos.topFirst.id);
    });

    it("gives the two-match pair its two kudos", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getHighlightKudos(client, {
        hashtagId: seededFilterPairs.twoMatches.hashtagId,
        departmentCode: seededFilterPairs.twoMatches.departmentCode,
      });

      expect(result.ok, "the highlight is served").toBe(true);
      if (!result.ok) return;
      expect(idsOf(result.data).sort()).toEqual([...seededFilterPairs.twoMatches.kudoIds].sort());
    });

    it("gives no rows and no error for the empty pair", async () => {
      const client = await signedInAs(getClients(), viewerOne);

      const result = await getHighlightKudos(client, {
        hashtagId: seededFilterPairs.noMatches.hashtagId,
        departmentCode: seededFilterPairs.noMatches.departmentCode,
      });

      expect(result).toEqual({ ok: true, data: [] });
    });
  });
}
