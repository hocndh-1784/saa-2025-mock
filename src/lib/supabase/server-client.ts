import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { parsePublicEnv } from "@/lib/env/public-env";

import { sessionCookieOptions } from "./session-cookie-options";

/**
 * A Supabase client for one request, acting as whoever the request cookies
 * say and limited by row level security. It uses the anon key; the
 * service-role key is never loaded by the app.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const publicEnv = parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  const cookieStore = await cookies();

  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Next.js refuses cookie writes while a page renders. The proxy has
          // already refreshed the session for this request, so nothing is lost.
        }
      },
    },
  });
}
