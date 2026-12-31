import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { failed, parseRows, readAsVerifiedCaller } from "../kudos/kudo-query-support";

// One entry per published kudos. The entry carries no sender, anonymous or not.
export type SpotlightReceiver = { kudoId: string; receiverName: string; createdAt: string };

export type SpotlightBoard = { total: number; receivers: SpotlightReceiver[] };

// The local API returns at most 1000 rows for one request (max_rows in the Supabase config).
const maxSpotlightEntries = 1000;

const spotlightRowSchema = z.object({ kudo_id: z.string(), receiver_name: z.string(), created_at: z.string() });

/**
 * The view `spotlight_receivers` holds published kudos only and has neither a
 * sender column nor a status column, so there is nothing more to filter on
 * here. The total is the exact count the database reports for that view, which
 * stays right even if the entries are ever cut at the row limit.
 */
export async function getSpotlight(client: SupabaseClient): Promise<KudoActionResult<SpotlightBoard>> {
  return readAsVerifiedCaller<SpotlightBoard>(client, async () => {
    const { data, error, count } = await client
      .from("spotlight_receivers")
      .select("kudo_id, receiver_name, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("kudo_id", { ascending: false })
      .limit(maxSpotlightEntries);
    if (error) {
      return failed("unexpected");
    }
    const receivers = parseRows(spotlightRowSchema, data).map((row) => ({
      kudoId: row.kudo_id,
      receiverName: row.receiver_name,
      createdAt: row.created_at,
    }));
    return { ok: true, data: { total: typeof count === "number" ? count : receivers.length, receivers } };
  });
}
