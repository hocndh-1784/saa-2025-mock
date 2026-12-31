"use server";

import { authorizeKudoCaller } from "@/features/kudos/authorize-kudo-caller";
import type { KudoActionResult } from "@/features/kudos/kudo-action-result";
import { revalidatePagesAfterWrite } from "@/features/kudos/revalidate-pages-after-write";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { openSecretBox, type SecretBoxOpening } from "./open-secret-box";

export async function openSecretBoxAction(): Promise<KudoActionResult<SecretBoxOpening>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }

    const result = await openSecretBox(client);
    if (result.ok) {
      revalidatePagesAfterWrite(["/profile"]);
    }
    return result;
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
