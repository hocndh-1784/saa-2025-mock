import type { SupabaseClient } from "@supabase/supabase-js";

import { homePath, loginFailedPath, type SignInOutcomePath } from "./auth-paths";
import { loadCurrentProfile } from "./load-current-profile";

/**
 * The last step of every sign-in, whichever provider started it. Only a
 * verified user with a profile row reaches the homepage. Any other session is
 * ended in this browser, so no half-accepted cookie stays behind.
 */
export async function completeSignIn(client: SupabaseClient): Promise<SignInOutcomePath> {
  if (await loadCurrentProfile(client)) {
    return homePath;
  }
  await client.auth.signOut({ scope: "local" });
  return loginFailedPath;
}
