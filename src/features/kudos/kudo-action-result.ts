import type { KudoValidationCode } from "./kudo-validation-codes";

export const kudoActionErrorCodes = [
  "not_signed_in",
  "profile_required",
  "invalid_input",
  "kudo_unavailable",
  "cannot_heart_own_kudo",
  "no_unopened_box",
  "upload_failed",
  "unexpected",
] as const;

export type KudoActionErrorCode = (typeof kudoActionErrorCodes)[number];

// Queries and actions answer with the same shape. A message key is the code
// itself under `errors.<code>`, or under `validation.<code>` for validation codes.
export type KudoActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: KudoActionErrorCode | KudoValidationCode };
