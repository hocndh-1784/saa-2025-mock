import type { SupabaseClient } from "@supabase/supabase-js";

import { getVerifiedCallerId } from "./verified-caller";

export type KudoCallerAuthorization =
  | { ok: true; userId: string }
  | { ok: false; error: "not_signed_in" | "profile_required" };

/**
 * Who may run a Kudos mutation: a user the auth server confirms who also has
 * a `profiles` row of their own. Row level security limits that table to the
 * caller's row, and the id read back is still compared with the verified id.
 * A failed read counts as no profile.
 */
export async function authorizeKudoCaller(client: SupabaseClient): Promise<KudoCallerAuthorization> {
  const userId = await getVerifiedCallerId(client);
  if (userId === null) {
    return { ok: false, error: "not_signed_in" };
  }

  try {
    const { data, error } = await client.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (error || data?.id !== userId) {
      return { ok: false, error: "profile_required" };
    }
    return { ok: true, userId };
  } catch {
    return { ok: false, error: "profile_required" };
  }
}
