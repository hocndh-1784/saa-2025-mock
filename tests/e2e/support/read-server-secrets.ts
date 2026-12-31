import { existsSync } from "node:fs";
import { resolve } from "node:path";

const serverSecretNames = ["SUPABASE_SERVICE_ROLE_KEY", "DEMO_ACCOUNT_PASSWORD"];

export type ServerSecrets = {
  values: string[];
  missingNames: string[];
};

/**
 * Loads the server-only secrets so a test can check that the browser never
 * sees them. Callers must compare with them and must never pass a value to
 * `expect`, a test title, a log or an attachment.
 */
export function readServerSecrets(): ServerSecrets {
  const envFile = resolve(process.cwd(), ".env.local");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const values: string[] = [];
  const missingNames: string[] = [];
  for (const name of serverSecretNames) {
    const value = process.env[name]?.trim();
    if (value) {
      values.push(value);
    } else {
      missingNames.push(name);
    }
  }
  return { values, missingNames };
}
