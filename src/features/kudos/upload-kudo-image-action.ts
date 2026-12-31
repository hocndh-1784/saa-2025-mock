"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { authorizeKudoCaller } from "./authorize-kudo-caller";
import type { KudoActionResult } from "./kudo-action-result";
import { uploadKudoImage } from "./upload-kudo-image";

export async function uploadKudoImageAction(formData: FormData): Promise<KudoActionResult<{ path: string }>> {
  try {
    const client = await createSupabaseServerClient();
    const caller = await authorizeKudoCaller(client);
    if (!caller.ok) {
      return caller;
    }

    const file = formData instanceof FormData ? formData.get("file") : null;
    if (!(file instanceof File)) {
      return { ok: false, error: "invalid_input" };
    }

    return await uploadKudoImage(client, file);
  } catch {
    return { ok: false, error: "unexpected" };
  }
}
