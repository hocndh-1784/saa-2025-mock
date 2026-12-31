import { describe, expect, it } from "vitest";

import { parseServerEnv } from "./server-env";

const completeSource = {
  SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-role-key",
  AUTH_MODE: "google",
};

function failureMessage(source: Record<string, string | undefined>): string {
  try {
    parseServerEnv(source);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
}

describe("parseServerEnv", () => {
  it("returns the values of a complete set", () => {
    expect(parseServerEnv(completeSource)).toEqual({
      SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-role-key",
      AUTH_MODE: "google",
    });
  });

  it("defaults AUTH_MODE to demo when it is absent", () => {
    const parsed = parseServerEnv({ ...completeSource, AUTH_MODE: undefined });

    expect(parsed.AUTH_MODE).toBe("demo");
  });

  it("names a missing required variable", () => {
    const message = failureMessage({ ...completeSource, SUPABASE_SERVICE_ROLE_KEY: undefined });

    expect(message).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it.each(["", "   "])("rejects a blank required variable (%j)", (blank) => {
    const message = failureMessage({ ...completeSource, SUPABASE_SERVICE_ROLE_KEY: blank });

    expect(message).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("rejects an unknown AUTH_MODE and keeps every value out of the message", () => {
    const message = failureMessage({ ...completeSource, AUTH_MODE: "leaky-mode-value" });

    expect(message).toContain("AUTH_MODE");
    expect(message).not.toContain("leaky-mode-value");
    expect(message).not.toContain("synthetic-service-role-key");
  });

  it("names every invalid variable in one failure", () => {
    const message = failureMessage({ AUTH_MODE: "leaky-mode-value" });

    expect(message).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(message).toContain("AUTH_MODE");
  });
});
