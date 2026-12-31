"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { authorizeKudoCaller } from "../kudos/authorize-kudo-caller";
import type { KudoActionResult } from "../kudos/kudo-action-result";
import { searchSunners, type SunnerHit } from "./search-sunners-query";

/** The Sunners a term finds, for the recipient field and for mentions. The caller is never among them. */
export async function searchSunnersAction(term: unknown): Promise<KudoActionResult<SunnerHit[]>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }
    if (typeof term !== "string") {
      return { ok: false, error: "invalid_input" };
    }

    const found = await searchSunners(client, term);
    if (!found.ok) {
      return found;
    }
    return {
      ok: true,
      data: found.data.map((hit) => ({ id: hit.id, name: hit.name, avatarUrl: hit.avatarUrl })),
    };
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
