import type { SupabaseClient } from "@supabase/supabase-js";

import { callbackPath, loginFailedPath } from "./auth-paths";

type OAuthStarter = { auth: Pick<SupabaseClient["auth"], "signInWithOAuth"> };

/**
 * Asks Supabase for the Google consent address. Google sends the visitor back
 * to the fixed callback path on the trusted app origin; nothing in that
 * address comes from the request. Without a trusted origin, or when Supabase
 * refuses, the result is the login error address.
 */
export async function resolveGoogleSignInUrl(client: OAuthStarter, appOrigin: string | null): Promise<string> {
  if (!appOrigin) {
    return loginFailedPath;
  }
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${appOrigin}${callbackPath}` },
  });
  return error || !data.url ? loginFailedPath : data.url;
}
