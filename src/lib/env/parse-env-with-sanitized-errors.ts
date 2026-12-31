import type { z } from "zod";

export function parseEnvWithSanitizedErrors<Schema extends z.ZodType>(
  schema: Schema,
  source: Record<string, string | undefined>,
): z.infer<Schema> {
  const result = schema.safeParse(source);
  if (result.success) {
    return result.data;
  }

  const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
  throw new Error(`Invalid or missing environment variables: ${names.join(", ")}`);
}
