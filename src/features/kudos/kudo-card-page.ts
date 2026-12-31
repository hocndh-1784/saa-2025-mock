import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoActionResult } from "./kudo-action-result";
import { kudoCardRowSchema } from "./kudo-card-mapping";
import { selectKudoCards, toKudoCards, type KudoCardQuery } from "./kudo-card-reader";
import {
  decodeFeedCursor,
  encodeFeedCursor,
  rowsAfterFilter,
  toFeedPosition,
  type FeedPosition,
} from "./kudo-feed-cursor";
import type { KudoPage } from "./kudo-feed-queries";
import { readRows } from "./kudo-query-support";

export const kudoPageSize = 10;

export type PageStart = { after: FeedPosition | null };

/** Where a page starts. Null for a cursor that is present and is not one this layer issued. */
export function pageStartOf(cursor: unknown): PageStart | null {
  if (cursor === null || cursor === undefined) {
    return { after: null };
  }
  const after = decodeFeedCursor(cursor);
  return after === null ? null : { after };
}

export function emptyKudoPage(): KudoActionResult<KudoPage> {
  return { ok: true, data: { items: [], nextCursor: null } };
}

/**
 * One page of cards, newest first by created_at and then id. `scope` narrows
 * the read of `kudo_cards` to the rows the caller's list is about. One row more
 * than a page is read, which tells whether another page follows without a
 * count, and the cursor points at the last card that is returned.
 */
export async function loadKudoCardPage(
  client: SupabaseClient,
  viewerId: string,
  start: PageStart,
  scope: (query: KudoCardQuery) => KudoCardQuery,
): Promise<KudoActionResult<KudoPage>> {
  let query = scope(selectKudoCards(client));
  if (start.after !== null) {
    query = query.or(rowsAfterFilter(start.after));
  }
  const rows = await readRows(
    kudoCardRowSchema,
    query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(kudoPageSize + 1),
  );

  const pageRows = rows.slice(0, kudoPageSize);
  const lastRow = pageRows[pageRows.length - 1];
  let nextCursor: string | null = null;
  if (rows.length > kudoPageSize && lastRow !== undefined) {
    const position = toFeedPosition(lastRow.created_at, lastRow.id);
    if (position === null) {
      throw new Error("The database returned a created_at this layer cannot carry in a cursor");
    }
    nextCursor = encodeFeedCursor(position);
  }

  return { ok: true, data: { items: await toKudoCards(client, viewerId, pageRows), nextCursor } };
}
