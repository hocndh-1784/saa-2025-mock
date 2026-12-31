import { describe, expect, it } from "vitest";

import { assertLocalSupabaseUrl } from "./assert-local-supabase.mjs";

function refusalMessage(value) {
  try {
    assertLocalSupabaseUrl(value);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
}

describe("assertLocalSupabaseUrl", () => {
  it.each([
    ["http://127.0.0.1:54321", "http://127.0.0.1:54321"],
    ["http://127.0.0.1:54321/", "http://127.0.0.1:54321"],
    ["http://localhost:54321", "http://localhost:54321"],
  ])("accepts %s and returns its origin", (value, origin) => {
    expect(assertLocalSupabaseUrl(value)).toBe(origin);
  });

  it.each([
    ["a hosted project", "https://abcdefghijklmnop.supabase.co"],
    ["a host that starts with localhost", "http://localhost.evil.test:54321"],
    ["a host that starts with the loopback address", "http://127.0.0.1.evil.test:54321"],
    ["loopback used as user info", "http://127.0.0.1:54321@evil.test"],
    ["loopback only in the query", "http://evil.test:54321/?next=http://127.0.0.1:54321"],
    ["embedded credentials", "http://user:pass@127.0.0.1:54321"],
    ["a LAN address", "http://192.168.1.10:54321"],
    ["the wildcard address", "http://0.0.0.0:54321"],
    ["IPv6 loopback", "http://[::1]:54321"],
    ["another port", "http://127.0.0.1:5432"],
    ["https on loopback", "https://127.0.0.1:54321"],
    ["a path", "http://127.0.0.1:54321/rest/v1"],
    ["a query string", "http://127.0.0.1:54321/?apikey=x"],
    ["an empty string", ""],
    ["text that is not a URL", "127.0.0.1"],
    ["undefined", undefined],
  ])("refuses %s", (_label, value) => {
    expect(() => assertLocalSupabaseUrl(value)).toThrow(/Refusing to use this Supabase URL/);
  });

  it("keeps the refused value out of the message", () => {
    const message = refusalMessage("https://user:leaky-secret@remote.example.test");

    expect(message).not.toBe("");
    expect(message).not.toContain("leaky-secret");
    expect(message).not.toContain("remote.example.test");
  });
});
