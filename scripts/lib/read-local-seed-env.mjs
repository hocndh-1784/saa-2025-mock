import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { assertLocalSupabaseUrl } from "./assert-local-supabase.mjs";

const knownSecrets = [];

/** Replaces every secret a seed script has read with a marker, for anything that is printed. */
export function withoutSecrets(text) {
  return knownSecrets.reduce((clean, secret) => clean.replaceAll(secret, "[redacted]"), text);
}

/**
 * Reads what a seed script needs from the environment, after `.env.local` when
 * the script runs in the project folder. The URL is checked before any secret
 * is looked at, so a script pointed away from the local stack stops there.
 *
 * @param {string[]} requiredSecretNames
 * @returns {{ url: string, secrets: Record<string, string> }}
 */
export function readLocalSeedEnv(requiredSecretNames) {
  const envFile = resolve(process.cwd(), ".env.local");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const url = assertLocalSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);

  const missing = requiredSecretNames.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
  const secrets = Object.fromEntries(requiredSecretNames.map((name) => [name, process.env[name].trim()]));
  knownSecrets.push(...Object.values(secrets));

  return { url, secrets };
}
