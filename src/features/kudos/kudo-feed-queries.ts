import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoActionResult } from "./kudo-action-result";
import { emptyKudoPage, loadKudoCardPage, pageStartOf } from "./kudo-card-page";
import type { KudoCard } from "./kudo-card-types";
import type { KudoFilters } from "./kudo-filters";
import { checkKudoFilters, publishedUnder } from "./kudo-query-filters";
import { failed, readAsVerifiedCaller } from "./kudo-query-support";

export type KudoPage = { items: KudoCard[]; nextCursor: string | null };

// Ten published kudos per page, newest first. The cursor is opaque to callers.
// A malformed cursor answers invalid_input (provisional).
export async function getKudoFeedPage(
  client: SupabaseClient,
  filters: KudoFilters,
  cursor: string | null,
): Promise<KudoActionResult<KudoPage>> {
  return readAsVerifiedCaller<KudoPage>(client, async (viewerId) => {
    const start = pageStartOf(cursor);
    if (start === null) {
      return failed("invalid_input");
    }
    const checkedFilters = checkKudoFilters(filters);
    if (checkedFilters === null) {
      return emptyKudoPage();
    }
    return loadKudoCardPage(client, viewerId, start, (query) => publishedUnder(query, checkedFilters));
  });
}
