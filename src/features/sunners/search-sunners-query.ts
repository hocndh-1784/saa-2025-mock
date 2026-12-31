import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "../kudos/kudo-action-result";
import { failed, readAsVerifiedCaller, readRows } from "../kudos/kudo-query-support";
import { isStorableText } from "../kudos/rich-text/storable-text";
import { normalizeSearchTerm, searchTermMaxLength } from "./normalize-search-term";

export type SunnerHit = { id: string; name: string; avatarUrl: string };

const maxHits = 10;

const sunnerRowSchema = z.object({ id: z.string(), full_name: z.string(), avatar_path: z.string() });

// A term of 1 to 50 characters, matched without regard to case or diacritics,
// with the caller left out and at most 10 results. A term that is empty or
// longer than 50 characters, or one holding `%`, `_` or `*`, matches only
// names that contain those characters literally, so it normally gives nothing.
//
// The length is that of the term as typed, trimmed and with letters composed.
// The match itself is done by the database function `search_sunners`, which
// takes the term as its one parameter and compares it as plain text. It leaves
// the caller out; the filter below does so again.
export async function searchSunners(client: SupabaseClient, term: string): Promise<KudoActionResult<SunnerHit[]>> {
  return readAsVerifiedCaller<SunnerHit[]>(client, async (callerId) => {
    if (typeof term !== "string") {
      return failed("invalid_input");
    }
    if (term.normalize("NFC").trim().length > searchTermMaxLength || !isStorableText(term)) {
      return { ok: true, data: [] };
    }
    const normalizedTerm = normalizeSearchTerm(term);
    if (normalizedTerm === "") {
      return { ok: true, data: [] };
    }
    const rows = await readRows(sunnerRowSchema, client.rpc("search_sunners", { term: normalizedTerm }));
    return {
      ok: true,
      data: rows
        .filter((row) => row.id !== callerId)
        .slice(0, maxHits)
        .map((row) => ({ id: row.id, name: row.full_name, avatarUrl: row.avatar_path })),
    };
  });
}
