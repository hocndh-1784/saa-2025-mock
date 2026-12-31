import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";

import type { KudoActionErrorCode } from "./kudo-action-result";
import type { KudoValidationCode } from "./kudo-validation-codes";

type KudoErrorCode = KudoActionErrorCode | KudoValidationCode;

export type KudoFunctionOutcome<Data, Refusal extends KudoErrorCode> =
  | { ok: true; data: Data }
  | { ok: false; error: Refusal | "not_signed_in" | "unexpected" };

function refusalOf<Refusal extends KudoErrorCode>(
  message: unknown,
  refusals: readonly Refusal[],
): Refusal | "not_signed_in" | "unexpected" {
  if (message === "not_authenticated") {
    return "not_signed_in";
  }
  return refusals.find((name) => name === message) ?? "unexpected";
}

/**
 * Calls one of the Kudos database functions. A database error becomes a code
 * only when its message is exactly a name on `refusals`, the list of names
 * that function raises. Any other error, a thrown error and a result that does
 * not match `resultShape` become `unexpected`, and nothing of the error leaves
 * this function.
 */
export async function callKudoFunction<Shape extends z.ZodType, Refusal extends KudoErrorCode>(
  client: SupabaseClient,
  name: string,
  args: Record<string, unknown>,
  refusals: readonly Refusal[],
  resultShape: Shape,
): Promise<KudoFunctionOutcome<z.infer<Shape>, Refusal>> {
  try {
    const { data, error } = await client.rpc(name, args);
    if (error) {
      return { ok: false, error: refusalOf(error.message, refusals) };
    }
    const result = resultShape.safeParse(data);
    return result.success ? { ok: true, data: result.data } : { ok: false, error: "unexpected" };
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
