"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { authorizeKudoCaller } from "./authorize-kudo-caller";
import type { KudoActionResult } from "./kudo-action-result";
import { getKudoFeedPage } from "./kudo-feed-queries";
import { parseKudoFilters } from "./kudo-filters";
import { getDepartments, getHashtags } from "./reference-list-queries";
import { signKudoImageUrls, type KudoFeedPageWithImages } from "./sign-kudo-image-urls";

function ownText(input: object, key: string): string | undefined {
  const value: unknown = Object.prototype.hasOwnProperty.call(input, key)
    ? (input as Record<string, unknown>)[key]
    : undefined;
  return typeof value === "string" ? value : undefined;
}

/** The two filter values as the address carries them, whatever the client sent. */
function searchParamsOf(input: unknown): Record<string, string | undefined> {
  if (typeof input !== "object" || input === null) {
    return {};
  }
  return { hashtag: ownText(input, "hashtag"), department: ownText(input, "department") };
}

/**
 * The feed page after `cursor` for the signed-in caller, under the filters
 * the board address would give. It reads only and refreshes no page.
 */
export async function loadKudoFeedPageAction(
  filters: unknown,
  cursor: unknown,
): Promise<KudoActionResult<KudoFeedPageWithImages>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }
    if (typeof cursor !== "string") {
      return { ok: false, error: "invalid_input" };
    }

    const [hashtags, departments] = await Promise.all([getHashtags(client), getDepartments(client)]);
    if (!hashtags.ok) {
      return hashtags;
    }
    if (!departments.ok) {
      return departments;
    }
    const knownFilters = parseKudoFilters(searchParamsOf(filters), {
      hashtagIds: hashtags.data.map((hashtag) => hashtag.id),
      departmentCodes: departments.data.map((department) => department.code),
    });

    const page = await getKudoFeedPage(client, knownFilters, cursor);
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
