"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { authorizeKudoCaller } from "./authorize-kudo-caller";
import type { KudoActionResult } from "./kudo-action-result";
import { revalidatePagesAfterWrite } from "./revalidate-pages-after-write";
import { toggleHeart, type HeartState } from "./toggle-heart";

export async function toggleHeartAction(kudoId: unknown): Promise<KudoActionResult<HeartState>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }

    const result = await toggleHeart(client, kudoId);
    if (result.ok) {
      revalidatePagesAfterWrite(["/kudos", "/profile"]);
    }
    return result;
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
