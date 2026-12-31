"use server";

import { authorizeKudoCaller } from "@/features/kudos/authorize-kudo-caller";
import type { KudoActionResult } from "@/features/kudos/kudo-action-result";
import { signKudoImageUrls, type KudoFeedPageWithImages } from "@/features/kudos/sign-kudo-image-urls";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { getMyKudosPage } from "./my-kudos-query";

/**
 * The page after `cursor` of the kudos the signed-in caller sent or received.
 * It takes no user id, so nobody can ask for the list of another person.
 */
export async function loadMyKudosPageAction(cursor: unknown): Promise<KudoActionResult<KudoFeedPageWithImages>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }
    if (typeof cursor !== "string") {
      return { ok: false, error: "invalid_input" };
    }

    const page = await getMyKudosPage(client, cursor);
    if (!page.ok) {
      return page;
    }
    return {
      ok: true,
      data: { items: await signKudoImageUrls(client, page.data.items), nextCursor: page.data.nextCursor },
    };
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
