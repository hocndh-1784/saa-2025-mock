import { z } from "zod";

import { parseEnvWithSanitizedErrors } from "./parse-env-with-sanitized-errors";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().trim().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  return parseEnvWithSanitizedErrors(publicEnvSchema, source);
}
