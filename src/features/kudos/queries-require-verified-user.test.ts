import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { getMyBadges } from "../profile/my-badges-query";
import { getMyKudosPage } from "../profile/my-kudos-query";
import { getMyStats } from "../profile/my-stats-query";
import { getSpotlight } from "../spotlight/spotlight-query";
import { searchSunners } from "../sunners/search-sunners-query";
import { getHighlightKudos } from "./highlight-queries";
import { getKudoFeedPage } from "./kudo-feed-queries";
import { getDepartments, getHashtags, getLatestPrizeRecipients, getLatestStarLevelChanges } from "./reference-list-queries";
import { createFakeKudoClient } from "./support/fake-kudo-client";

const caller = syntheticAccountId(3);
const noFilters = { hashtagId: null, departmentCode: null };

// Every query the data layer defines, each called with only a client.
const queries: Array<[string, (client: SupabaseClient) => Promise<unknown>]> = [
  ["the feed", (client) => getKudoFeedPage(client, noFilters, null)],
  ["the highlight", (client) => getHighlightKudos(client, noFilters)],
  ["my stats", getMyStats],
  ["my badges", getMyBadges],
  ["my kudos", (client) => getMyKudosPage(client, null)],
  ["the spotlight", getSpotlight],
  ["the latest prize recipients", getLatestPrizeRecipients],
  ["the latest star-level changes", getLatestStarLevelChanges],
  ["the hashtags", getHashtags],
  ["the departments", getDepartments],
  ["the Sunner search", (client) => searchSunners(client, "sunner")],
];

describe("every query answers not_signed_in when the auth server confirms no user", () => {
  it.each(queries)("%s answers not_signed_in with no table, rpc or storage call", async (_name, query) => {
    const fake = createFakeKudoClient({ user: null, sessionUser: { id: caller } });

    expect(await query(fake.client)).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.getUser, "the auth server was asked").toBeGreaterThan(0);
    expect(fake.calls.getSession, "the session is never read").toBe(0);
    expect(fake.calls.from).toEqual([]);
    expect(fake.calls.rpc).toEqual([]);
    expect(fake.calls.storage).toEqual([]);
  });
});
