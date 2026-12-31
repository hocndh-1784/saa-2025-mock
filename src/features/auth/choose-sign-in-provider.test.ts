import { describe, expect, it } from "vitest";

import { chooseSignInProvider, type DemoProviderLockInput } from "./auth-mode";

const localDemo: DemoProviderLockInput = {
  authMode: "demo",
  supabaseUrl: "http://127.0.0.1:54321",
  requestHost: "127.0.0.1:3100",
};

describe("chooseSignInProvider", () => {
  it("uses the demo provider when demo mode, the local stack and a loopback host hold together", () => {
    expect(chooseSignInProvider(localDemo)).toBe("demo");
  });

  it.each([
    ["google mode", { authMode: "google" }],
    ["a missing mode", { authMode: undefined }],
    ["an empty mode", { authMode: "" }],
    ["demo mode against a hosted project", { supabaseUrl: "https://abcdefghijklmnop.supabase.co" }],
    ["demo mode without a Supabase address", { supabaseUrl: undefined }],
    ["demo mode reached through a public host", { requestHost: "saa.example.test" }],
    ["demo mode reached through a LAN address", { requestHost: "192.168.1.10:3100" }],
    ["demo mode without a host", { requestHost: null }],
  ])("uses the real provider for %s", (_label, change) => {
    expect(chooseSignInProvider({ ...localDemo, ...change })).toBe("google");
  });
});
