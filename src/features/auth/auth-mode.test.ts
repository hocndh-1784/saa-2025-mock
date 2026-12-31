import { describe, expect, it } from "vitest";

import { isDemoProviderEnabled, type DemoProviderLockInput } from "./auth-mode";

const localDemo: DemoProviderLockInput = {
  authMode: "demo",
  supabaseUrl: "http://127.0.0.1:54321",
  requestHost: "localhost:3100",
};

describe("isDemoProviderEnabled (AC-A-01)", () => {
  it.each([
    ["the 127.0.0.1 stack and a localhost app", localDemo],
    ["the localhost stack", { ...localDemo, supabaseUrl: "http://localhost:54321" }],
    ["a 127.0.0.1 app", { ...localDemo, requestHost: "127.0.0.1:3000" }],
    ["an app host without a port", { ...localDemo, requestHost: "localhost" }],
  ])("opens the demo provider for explicit demo mode, %s", (_label, input) => {
    expect(isDemoProviderEnabled(input)).toBe(true);
  });

  it.each([
    ["google mode", "google"],
    ["a missing mode", undefined],
    ["an empty mode", ""],
    ["another letter case", "DEMO"],
    ["padding around the value", " demo "],
    ["an unknown mode", "demo-and-google"],
  ])("stays closed for %s, even on a local stack", (_label, authMode) => {
    expect(isDemoProviderEnabled({ ...localDemo, authMode })).toBe(false);
  });

  it.each([
    ["a hosted project", "https://abcdefghijklmnop.supabase.co"],
    ["a host that starts with localhost", "http://localhost.evil.test:54321"],
    ["a host that starts with the loopback address", "http://127.0.0.1.evil.test:54321"],
    ["loopback used as user info", "http://127.0.0.1:54321@evil.test"],
    ["another local port", "http://127.0.0.1:54322"],
    ["https on loopback", "https://127.0.0.1:54321"],
    ["a path on the local stack", "http://127.0.0.1:54321/auth/v1"],
    ["a LAN address", "http://192.168.1.10:54321"],
    ["an empty URL", ""],
    ["a missing URL", undefined],
  ])("stays closed in demo mode when the Supabase URL is %s", (_label, supabaseUrl) => {
    expect(isDemoProviderEnabled({ ...localDemo, supabaseUrl })).toBe(false);
  });

  it.each([
    ["a public host", "saa.example.test"],
    ["a host that starts with localhost", "localhost.evil.test:3100"],
    ["a host that starts with the loopback address", "127.0.0.1.evil.test"],
    ["a LAN address", "192.168.1.10:3100"],
    ["the wildcard address", "0.0.0.0:3100"],
    ["loopback used as user info", "localhost:3100@evil.test"],
    ["an empty host", ""],
    ["a missing host", null],
    ["an undefined host", undefined],
  ])("stays closed in demo mode when the app is reached through %s", (_label, requestHost) => {
    expect(isDemoProviderEnabled({ ...localDemo, requestHost })).toBe(false);
  });
});
