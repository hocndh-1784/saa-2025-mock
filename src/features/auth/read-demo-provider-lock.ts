import "server-only";

import { headers } from "next/headers";

import type { DemoProviderLockInput } from "./auth-mode";

/**
 * The three facts the demo lock is decided on, read on the server for the
 * current request. `AUTH_MODE` is read as written: a missing value is not
 * turned into `demo` here.
 */
export async function readDemoProviderLock(): Promise<DemoProviderLockInput> {
  return {
    authMode: process.env.AUTH_MODE,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    requestHost: (await headers()).get("host"),
  };
}
