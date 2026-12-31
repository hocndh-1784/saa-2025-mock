import { z } from "zod";

import { parseEnvWithSanitizedErrors } from "./parse-env-with-sanitized-errors";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1),
  AUTH_MODE: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(["demo", "google"]).default("demo"),
  ),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return parseEnvWithSanitizedErrors(serverEnvSchema, source);
}
