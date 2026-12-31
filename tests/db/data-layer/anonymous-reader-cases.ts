import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { KudoActionResult } from "../../../src/features/kudos/kudo-action-result";
import { getHighlightKudos } from "../../../src/features/kudos/highlight-queries";
import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import { getHashtags, getDepartments, getLatestPrizeRecipients, getLatestStarLevelChanges } from "../../../src/features/kudos/reference-list-queries";
import { getMyBadges } from "../../../src/features/profile/my-badges-query";
import { getMyKudosPage } from "../../../src/features/profile/my-kudos-query";
import { getMyStats } from "../../../src/features/profile/my-stats-query";
import { searchSunners } from "../../../src/features/sunners/search-sunners-query";
import { getSpotlight } from "../../../src/features/spotlight/spotlight-query";
import { noFilters } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";

type AnonymousQuery = [string, (client: SupabaseClient) => Promise<KudoActionResult<unknown>>];

const queries: AnonymousQuery[] = [
  ["getMyStats", getMyStats],
  ["getMyBadges", getMyBadges],
  ["getMyKudosPage", (client) => getMyKudosPage(client, null)],
  ["getKudoFeedPage", (client) => getKudoFeedPage(client, noFilters, null)],
  ["getHighlightKudos", (client) => getHighlightKudos(client, noFilters)],
  ["getSpotlight", getSpotlight],
  ["getHashtags", getHashtags],
  ["getDepartments", getDepartments],
  ["getLatestPrizeRecipients", getLatestPrizeRecipients],
  ["getLatestStarLevelChanges", getLatestStarLevelChanges],
  ["searchSunners", (client) => searchSunners(client, "sunner")],
];

export function registerAnonymousReaderCases(getClients: () => LocalSupabaseTestClients): void {
  describe("a reader who is not signed in gets not_signed_in and no data (KB-24, PF-1)", () => {
    it.each(queries)("%s answers not_signed_in", async (_name, query) => {
      expect(await query(getClients().anon)).toEqual({ ok: false, error: "not_signed_in" });
    });
  });
}
