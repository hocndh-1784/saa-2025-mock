import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { callKudoFunction } from "../kudos/call-kudo-database-function";
import type { KudoActionResult } from "../kudos/kudo-action-result";
import { getVerifiedCallerId } from "../kudos/verified-caller";

export type SecretBoxOpening = { badgeName: string; boxesLeft: number };

const openSecretBoxRefusals = ["no_unopened_box"] as const;

const openedBoxRows = z.tuple([
  z.object({ badge_name: z.string().min(1), boxes_left: z.number().int().nonnegative() }),
]);

// Opens the caller's oldest unopened box. Two calls never open the same box.
export async function openSecretBox(client: SupabaseClient): Promise<KudoActionResult<SecretBoxOpening>> {
  const callerId = await getVerifiedCallerId(client);
  if (callerId === null) {
    return { ok: false, error: "not_signed_in" };
  }

  const outcome = await callKudoFunction(client, "open_secret_box", {}, openSecretBoxRefusals, openedBoxRows);
  if (!outcome.ok) {
    return outcome;
  }
  const [row] = outcome.data;
  return { ok: true, data: { badgeName: row.badge_name, boxesLeft: row.boxes_left } };
}
