import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoActionResult } from "./kudo-action-result";
import { kudoCardRowSchema } from "./kudo-card-mapping";
import { selectKudoCards, toKudoCards } from "./kudo-card-reader";
import type { KudoCard } from "./kudo-card-types";
import type { KudoFilters } from "./kudo-filters";
import { checkKudoFilters, publishedUnder } from "./kudo-query-filters";
import { readAsVerifiedCaller, readRows } from "./kudo-query-support";

const highlightSize = 5;

// At most five published kudos under the filters, most hearts first, newer first on a tie.
export async function getHighlightKudos(
  client: SupabaseClient,
  filters: KudoFilters,
): Promise<KudoActionResult<KudoCard[]>> {
  return readAsVerifiedCaller<KudoCard[]>(client, async (viewerId) => {
    const checkedFilters = checkKudoFilters(filters);
    if (checkedFilters === null) {
      return { ok: true, data: [] };
    }
    const rows = await readRows(
      kudoCardRowSchema,
      publishedUnder(selectKudoCards(client), checkedFilters)
        .order("heart_count", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(highlightSize),
    );
    return { ok: true, data: await toKudoCards(client, viewerId, rows) };
  });
}
