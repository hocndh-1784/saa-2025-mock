"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { authorizeKudoCaller } from "./authorize-kudo-caller";
import type { KudoActionResult } from "./kudo-action-result";
import { revalidatePagesAfterWrite } from "./revalidate-pages-after-write";
import { sendKudo } from "./send-kudo";

export async function sendKudoAction(input: unknown): Promise<KudoActionResult<{ kudoId: string }>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }

    const result = await sendKudo(client, input);
    if (result.ok) {
      revalidatePagesAfterWrite(["/kudos", "/profile"]);
    }
    return result;
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
