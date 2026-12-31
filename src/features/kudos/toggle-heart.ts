import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { callKudoFunction } from "./call-kudo-database-function";
import type { KudoActionResult } from "./kudo-action-result";
import { getVerifiedCallerId } from "./verified-caller";

export type HeartState = { hearted: boolean; heartCount: number };

const toggleHeartRefusals = ["profile_required", "kudo_unavailable", "cannot_heart_own_kudo"] as const;

const kudoIdShape = z.uuid();

const heartStateRows = z.tuple([
  z.object({ hearted: z.boolean(), heart_count: z.number().int().nonnegative() }),
]);

// `kudoId` arrives untyped from the browser; a value that is not a uuid answers invalid_input.
export async function toggleHeart(client: SupabaseClient, kudoId: unknown): Promise<KudoActionResult<HeartState>> {
  const callerId = await getVerifiedCallerId(client);
  if (callerId === null) {
    return { ok: false, error: "not_signed_in" };
  }

  const id = kudoIdShape.safeParse(kudoId);
  if (!id.success) {
    return { ok: false, error: "invalid_input" };
  }

  const outcome = await callKudoFunction(client, "toggle_heart", { kudo: id.data }, toggleHeartRefusals, heartStateRows);
  if (!outcome.ok) {
    return outcome;
  }
  const [row] = outcome.data;
  return { ok: true, data: { hearted: row.hearted, heartCount: row.heart_count } };
}
