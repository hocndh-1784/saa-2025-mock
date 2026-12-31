import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The caller's id as the auth server confirms it, or null. `getUser()` asks
 * the auth server, while `getSession()` only decodes the cookie, so nothing
 * in the data layer reads the session. A failed lookup counts as signed out.
 */
export async function getVerifiedCallerId(client: SupabaseClient): Promise<string | null> {
  try {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) {
      return null;
    }
    return data.user.id;
  } catch {
    return null;
  }
}
