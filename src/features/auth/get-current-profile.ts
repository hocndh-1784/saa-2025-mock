import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { loginPath } from "./auth-paths";
import { loadCurrentProfile, type CurrentProfile } from "./load-current-profile";

/**
 * The verified visitor of this request, or null. Pages and server actions
 * call this themselves and do not rely on the proxy having run.
 */
export const getCurrentProfile = cache(
  async (): Promise<CurrentProfile | null> => loadCurrentProfile(await createSupabaseServerClient()),
);

/** For a protected page or action: the visitor, or a redirect to the login page. */
export async function requireCurrentProfile(): Promise<CurrentProfile> {
  return (await getCurrentProfile()) ?? redirect(loginPath);
}
