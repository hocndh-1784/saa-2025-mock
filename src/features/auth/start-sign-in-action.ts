"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { chooseSignInProvider } from "./auth-mode";
import { demoProviderPath } from "./auth-paths";
import { resolveGoogleSignInUrl } from "./google-sign-in";
import { readDemoProviderLock } from "./read-demo-provider-lock";
import { resolveTrustedAppOrigin } from "./trusted-app-origin";

export async function startSignIn(): Promise<never> {
  const lock = await readDemoProviderLock();
  if (chooseSignInProvider(lock) === "demo") {
    redirect(demoProviderPath);
  }

  const supabase = await createSupabaseServerClient();
  redirect(await resolveGoogleSignInUrl(supabase, resolveTrustedAppOrigin(lock.requestHost)));
}
