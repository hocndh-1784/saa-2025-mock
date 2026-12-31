import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";

import type { KudoActionErrorCode, KudoActionResult } from "./kudo-action-result";
import { getVerifiedCallerId } from "./verified-caller";

type DatabaseAnswer = PromiseLike<{ data: unknown; error: unknown }>;

export function failed(error: KudoActionErrorCode): { ok: false; error: KudoActionErrorCode } {
  return { ok: false, error };
}

/**
 * Runs one read for the user the auth server confirms, and for nobody else:
 * without a confirmed user it answers `not_signed_in` before `read` is called.
 * Whatever `read` throws, a refused or malformed database answer included,
 * becomes `unexpected`, so no database message, SQLSTATE or row content
 * reaches the result.
 */
export async function readAsVerifiedCaller<Data>(
  client: SupabaseClient,
  read: (callerId: string) => Promise<KudoActionResult<Data>>,
): Promise<KudoActionResult<Data>> {
  try {
    const callerId = await getVerifiedCallerId(client);
    if (callerId === null) {
      return failed("not_signed_in");
    }
    return await read(callerId);
  } catch {
    return failed("unexpected");
  }
}

/** The rows of a database answer, checked against `shape`. Throws when the answer is not that. */
export function parseRows<Shape extends z.ZodType>(shape: Shape, data: unknown): z.infer<Shape>[] {
  const rows: unknown = data ?? [];
  if (!Array.isArray(rows)) {
    throw new Error("The database answered with something other than rows");
  }
  return rows.map((row: unknown) => {
    const parsed = shape.safeParse(row);
    if (!parsed.success) {
      throw new Error("The database answered with a row of an unexpected shape");
    }
    return parsed.data;
  });
}

/** Awaits a query and returns its rows. Throws on a database error, to be caught by `readAsVerifiedCaller`. */
export async function readRows<Shape extends z.ZodType>(shape: Shape, query: DatabaseAnswer): Promise<z.infer<Shape>[]> {
  const { data, error } = await query;
  if (error) {
    throw new Error("The database refused the read");
  }
  return parseRows(shape, data);
}
