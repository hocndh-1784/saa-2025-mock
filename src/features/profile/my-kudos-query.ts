import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { loadKudoCardPage, pageStartOf } from "../kudos/kudo-card-page";
import { isCanonicalUuid } from "../kudos/kudo-feed-cursor";
import type { KudoPage } from "../kudos/kudo-feed-queries";
import { failed, readAsVerifiedCaller } from "../kudos/kudo-query-support";

// Kudos the caller sent or received, newest first, ten per page. Hidden kudos
// appear only to their sender, with status "hidden" (provisional, PF-6).
export async function getMyKudosPage(client: SupabaseClient, cursor: string | null): Promise<KudoActionResult<KudoPage>> {
  return readAsVerifiedCaller<KudoPage>(client, async (callerId) => {
    const start = pageStartOf(cursor);
    if (start === null) {
      return failed("invalid_input");
    }
    // The id comes from the auth server, not from the caller of this function.
    // It is still held to the uuid pattern before it is written into a filter string.
    if (!isCanonicalUuid(callerId)) {
      return failed("unexpected");
    }
    // No status filter: `kudo_cards` shows a hidden kudos to its sender alone,
    // which is the one place the data layer lets a hidden kudos through.
    const sentOrReceived = `sender_id.eq."${callerId}",receiver_id.eq."${callerId}"`;
    return loadKudoCardPage(client, callerId, start, (query) => query.or(sentOrReceived));
  });
}
