import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The same two origins as scripts/lib/assert-local-supabase.mjs. The rule is
// repeated here because Playwright loads specs as CommonJS and that file is an
// ES module.
const localOrigins = new Set(["http://127.0.0.1:54321", "http://localhost:54321"]);

function localSupabaseOrigin(value: string | undefined): string {
  let url: URL;
  try {
    url = new URL(value ?? "");
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing or is not a URL.");
  }
  const isExactLocalOrigin =
    localOrigins.has(url.origin) &&
    url.username === "" &&
    url.password === "" &&
    url.pathname === "/" &&
    url.search === "" &&
    url.hash === "";
  if (!isExactLocalOrigin) {
    throw new Error("Browser tests only talk to the local Supabase stack on port 54321.");
  }
  return url.origin;
}

let client: SupabaseClient | null = null;

/**
 * A service-role client for the Node side of a browser test: reading what a
 * screen stored and removing the rows a test created. The key stays in this
 * process. Never hand it to the page, `expect`, a test title, a log or an
 * attachment.
 */
export function localServiceRoleClient(): SupabaseClient {
  if (client) {
    return client;
  }
  const envFile = resolve(process.cwd(), ".env.local");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const origin = localSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set for the browser tests.");
  }
  client = createClient(origin, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
