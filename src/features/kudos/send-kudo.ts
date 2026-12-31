import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { callKudoFunction } from "./call-kudo-database-function";
import type { KudoActionResult } from "./kudo-action-result";
import { parseSendKudoInput } from "./send-kudo-schema";
import { getVerifiedCallerId } from "./verified-caller";

const sendKudoRefusals = [
  "profile_required",
  "recipient_required",
  "unknown_recipient",
  "cannot_send_to_self",
  "body_required",
  "body_too_long",
  "title_too_long",
  "nickname_too_long",
  "hashtag_required",
  "too_many_hashtags",
  "unknown_hashtag",
  "too_many_images",
  "image_path_not_owned",
  "anonymous_images_not_supported",
] as const;

const newKudoId = z.uuid();

// The input is `unknown` and is validated on the server. Unknown keys (senderId, sender_id, bodyText) answer invalid_input.
// The caller is the user the auth server confirms. The plain text is derived from `body` on the server.
export async function sendKudo(
  client: SupabaseClient,
  input: unknown,
): Promise<KudoActionResult<{ kudoId: string }>> {
  const callerId = await getVerifiedCallerId(client);
  if (callerId === null) {
    return { ok: false, error: "not_signed_in" };
  }

  const parsed = parseSendKudoInput(input, callerId);
  if (!parsed.ok) {
    return { ok: false, error: parsed.code };
  }

  const { value } = parsed;
  const outcome = await callKudoFunction(
    client,
    "send_kudo",
    {
      receiver: value.receiverId,
      title: value.title,
      body_json: value.body,
      body_text: value.bodyText,
      hashtag_ids: value.hashtagIds,
      image_paths: value.imagePaths,
      is_anonymous: value.isAnonymous,
      nickname: value.nickname,
    },
    sendKudoRefusals,
    newKudoId,
  );
  return outcome.ok ? { ok: true, data: { kudoId: outcome.data } } : outcome;
}
