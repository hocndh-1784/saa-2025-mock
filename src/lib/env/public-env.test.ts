import { describe, expect, it } from "vitest";

import { parsePublicEnv } from "./public-env";

const completeSource = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "synthetic-anon-key",
};

function failureMessage(source: Record<string, string | undefined>): string {
  try {
    parsePublicEnv(source);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
}

describe("parsePublicEnv", () => {
  it("returns the values of a complete set", () => {
    expect(parsePublicEnv(completeSource)).toEqual(completeSource);
  });

  it.each(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const)(
    "names %s when it is missing",
    (name) => {
      expect(failureMessage({ ...completeSource, [name]: undefined })).toContain(name);
    },
  );

  it.each(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const)(
    "rejects %s when it is blank",
    (name) => {
      expect(failureMessage({ ...completeSource, [name]: "  " })).toContain(name);
    },
  );

  it("rejects a malformed URL and keeps the value out of the message", () => {
    const message = failureMessage({ ...completeSource, NEXT_PUBLIC_SUPABASE_URL: "not-a-url" });

    expect(message).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(message).not.toContain("not-a-url");
  });
});
