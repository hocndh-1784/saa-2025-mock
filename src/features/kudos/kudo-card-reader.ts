import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { kudoCardColumns, profileIdsOnCards, toKudoCard, type KudoCardRow } from "./kudo-card-mapping";
import type { KudoCard } from "./kudo-card-types";
import { readRows } from "./kudo-query-support";

const starRowSchema = z.object({ profile_id: z.string(), star_level: z.number().nullable() });

/**
 * A read of the view `kudo_cards`, which shows a viewer every published kudos
 * and their own hidden ones. A caller that wants published kudos only has to
 * say so with a filter on `status`.
 */
export function selectKudoCards(client: SupabaseClient) {
  return client.from("kudo_cards").select(kudoCardColumns);
}

export type KudoCardQuery = ReturnType<typeof selectKudoCards>;

/** Turns rows of `kudo_cards` into cards, with star levels read from the view `profile_stars`. */
export async function toKudoCards(
  client: SupabaseClient,
  viewerId: string,
  rows: readonly KudoCardRow[],
): Promise<KudoCard[]> {
  const profileIds = profileIdsOnCards(rows);
  const starLevels = new Map<string, number>();
  if (profileIds.length > 0) {
    const starRows = await readRows(
      starRowSchema,
      client.from("profile_stars").select("profile_id, star_level").in("profile_id", profileIds),
    );
    for (const starRow of starRows) {
      starLevels.set(starRow.profile_id, starRow.star_level ?? 0);
    }
  }
  return rows.map((row) => toKudoCard(row, viewerId, starLevels));
}
