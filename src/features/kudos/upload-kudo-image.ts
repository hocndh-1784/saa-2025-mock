import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoActionResult } from "./kudo-action-result";
import { validateImageFile, type KudoImageMimeType } from "./validate-image-file";
import { getVerifiedCallerId } from "./verified-caller";

const kudoImagesBucket = "kudo-images";

const extensionOfType: Record<KudoImageMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

// PNG, JPEG or WebP decided by the leading bytes, at most 5,242,880 bytes, not empty.
// The stored path is `<caller id>/<uuid>.<ext>`; the client's file name is never used.
export async function uploadKudoImage(client: SupabaseClient, file: File): Promise<KudoActionResult<{ path: string }>> {
  const callerId = await getVerifiedCallerId(client);
  if (callerId === null) {
    return { ok: false, error: "not_signed_in" };
  }

  const validation = await validateImageFile(file);
  if (!validation.ok) {
    return { ok: false, error: validation.code };
  }

  const path = `${callerId}/${crypto.randomUUID()}.${extensionOfType[validation.type]}`;
  try {
    // storage-js ignores `contentType` for a Blob body and sends the Blob's own
    // type and file name, which the client chose. Raw bytes carry neither.
    const bytes = await file.arrayBuffer();
    const { error } = await client.storage
      .from(kudoImagesBucket)
      .upload(path, bytes, { contentType: validation.type, upsert: false });
    if (error) {
      return { ok: false, error: "upload_failed" };
    }
  } catch {
    return { ok: false, error: "upload_failed" };
  }
  return { ok: true, data: { path } };
}
