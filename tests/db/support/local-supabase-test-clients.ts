import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { assertLocalSupabaseUrl } from "../../../scripts/lib/assert-local-supabase.mjs";
import { parsePublicEnv } from "../../../src/lib/env/public-env";
import { parseServerEnv } from "../../../src/lib/env/server-env";

export type SignInAttempt = {
  client: SupabaseClient;
  signInError: string | null;
};

export type LocalSupabaseTestClients = {
  anon: SupabaseClient;
  serviceRole: SupabaseClient;
  signInOnce: (email: string) => Promise<SignInAttempt>;
};

const statelessAuth = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

function loadLocalEnvFile(): void {
  const envFile = resolve(process.cwd(), ".env.local");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
}

export function connectToLocalSupabase(): LocalSupabaseTestClients {
  loadLocalEnvFile();
  const publicEnv = parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  const serverEnv = parseServerEnv({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    AUTH_MODE: process.env.AUTH_MODE,
  });
  const localUrl = assertLocalSupabaseUrl(publicEnv.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const attempts = new Map<string, Promise<SignInAttempt>>();

  async function signIn(email: string): Promise<SignInAttempt> {
    const client = createClient(localUrl, anonKey, statelessAuth);
    const password = process.env.DEMO_ACCOUNT_PASSWORD?.trim();
    if (!password) {
      return { client, signInError: "DEMO_ACCOUNT_PASSWORD is not set; the seed has not written it" };
    }
    const { error } = await client.auth.signInWithPassword({ email, password });
    return { client, signInError: error ? error.message : null };
  }

  return {
    anon: createClient(localUrl, anonKey, statelessAuth),
    serviceRole: createClient(localUrl, serverEnv.SUPABASE_SERVICE_ROLE_KEY, statelessAuth),
    signInOnce(email) {
      const existing = attempts.get(email);
      if (existing) {
        return existing;
      }
      const attempt = signIn(email);
      attempts.set(email, attempt);
      return attempt;
    },
  };
}
