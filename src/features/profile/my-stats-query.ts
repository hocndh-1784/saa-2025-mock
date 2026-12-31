import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { failed, readAsVerifiedCaller, readRows } from "../kudos/kudo-query-support";

export type MyStats = {
  kudosReceived: number;
  kudosSent: number;
  heartsReceived: number;
  boxesOpened: number;
  boxesUnopened: number;
};

const count = z.number().int().nonnegative();

const myStatsRowSchema = z.object({
  kudos_received: count,
  kudos_sent: count,
  hearts_received: count,
  boxes_opened: count,
  boxes_unopened: count,
});

// The caller's own numbers only. No user id is taken as an argument: the view
// `my_stats` works them out for auth.uid() and always holds exactly one row.
export async function getMyStats(client: SupabaseClient): Promise<KudoActionResult<MyStats>> {
  return readAsVerifiedCaller<MyStats>(client, async () => {
    const [row] = await readRows(
      myStatsRowSchema,
      client
        .from("my_stats")
        .select("kudos_received, kudos_sent, hearts_received, boxes_opened, boxes_unopened")
        .limit(1),
    );
    if (row === undefined) {
      return failed("unexpected");
    }
    return {
      ok: true,
      data: {
        kudosReceived: row.kudos_received,
        kudosSent: row.kudos_sent,
        heartsReceived: row.hearts_received,
        boxesOpened: row.boxes_opened,
        boxesUnopened: row.boxes_unopened,
      },
    };
  });
}
