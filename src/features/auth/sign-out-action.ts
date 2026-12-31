"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { loginPath } from "./auth-paths";

/**
 * Ends the session of this browser only. The synthetic accounts are shared,
 * so a sign-out must not end the sessions other browsers hold for the same
 * account.
 */
export async function signOut(): Promise<never> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(loginPath);
}
