import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { readAsVerifiedCaller, readRows } from "../kudos/kudo-query-support";

export type MyBadge = { badgeId: number; badgeName: string; openedAt: string };

const myBadgeRowSchema = z.object({ badge_id: z.number(), badge_name: z.string(), opened_at: z.string() });

// One entry per box the caller has opened, the newest opening first. The view
// `my_badges` holds only the boxes of auth.uid().
export async function getMyBadges(client: SupabaseClient): Promise<KudoActionResult<MyBadge[]>> {
  return readAsVerifiedCaller<MyBadge[]>(client, async () => {
    const rows = await readRows(
      myBadgeRowSchema,
      client
        .from("my_badges")
        .select("badge_id, badge_name, opened_at")
        .order("opened_at", { ascending: false })
        .order("badge_id", { ascending: true }),
    );
    return {
      ok: true,
      data: rows.map((row) => ({ badgeId: row.badge_id, badgeName: row.badge_name, openedAt: row.opened_at })),
    };
  });
}
