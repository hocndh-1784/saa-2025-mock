import { assertLocalSupabaseUrl } from "../../../scripts/lib/assert-local-supabase.mjs";
import { isLoopbackHost } from "./trusted-app-origin";

export type DemoProviderLockInput = {
  authMode: string | undefined;
  supabaseUrl: string | undefined;
  requestHost: string | null | undefined;
};

function isLocalSupabaseUrl(supabaseUrl: string | undefined): boolean {
  try {
    assertLocalSupabaseUrl(supabaseUrl);
    return true;
  } catch {
    return false;
  }
}

/**
 * The demo provider signs people in with a shared password, so it opens only
 * when all three hold: demo mode was asked for by name, Supabase is the local
 * stack, and the app was reached through a loopback host.
 */
export function isDemoProviderEnabled({ authMode, supabaseUrl, requestHost }: DemoProviderLockInput): boolean {
  return authMode === "demo" && isLocalSupabaseUrl(supabaseUrl) && isLoopbackHost(requestHost);
}

export type SignInProvider = "demo" | "google";

/** Sign-in goes to the real provider whenever the demo lock is not fully open. */
export function chooseSignInProvider(lock: DemoProviderLockInput): SignInProvider {
  return isDemoProviderEnabled(lock) ? "demo" : "google";
}
