"use server";

import { redirect } from "next/navigation";

import { isDemoProviderEnabled } from "@/features/auth/auth-mode";
import { loginFailedPath } from "@/features/auth/auth-paths";
import { completeSignIn } from "@/features/auth/complete-sign-in";
import { attemptDemoSignIn } from "@/features/auth/demo-sign-in";
import { readDemoProviderLock } from "@/features/auth/read-demo-provider-lock";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

/**
 * The form posts one field, `choice`. The lock is checked again here because
 * an action can be called without the page that shows the form.
 */
export async function demoSignIn(formData: FormData): Promise<never> {
  const supabase = await createSupabaseServerClient();

  const signedIn = await attemptDemoSignIn(
    {
      isProviderEnabled: isDemoProviderEnabled(await readDemoProviderLock()),
      password: process.env.DEMO_ACCOUNT_PASSWORD?.trim(),
      signIn: async (credentials) => {
        const { error } = await supabase.auth.signInWithPassword(credentials);
        return error === null;
      },
    },
    formData.get("choice"),
  );

  redirect(signedIn ? await completeSignIn(supabase) : loginFailedPath);
}
