import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { proxy } from "./proxy";

// Every request here is signed out and carries no session cookie. The Supabase
// client then answers "no session" by itself, so no test reaches the network.
function visit(path: string, host = "127.0.0.1:3100") {
  return proxy(new NextRequest(`http://127.0.0.1:3100${path}`, { headers: { host } }));
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "not-a-real-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("proxy", () => {
  it.each([
    ["a public host", "saa.example.test"],
    ["a LAN address", "192.168.1.10:3100"],
    ["a loopback name with an impossible port", "localhost:99999"],
  ])("answers 400 without a redirect for %s", async (_label, host) => {
    const response = await visit("/awards", host);

    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects a signed-out visitor of a protected page to the login page of this origin", async () => {
    const response = await visit("/awards");

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://127.0.0.1:3100/login");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("drops the query of the request from the redirect", async () => {
    const response = await visit("/awards?next=https://evil.test/&redirect=//evil.test/");

    expect(response.headers.get("location")).toBe("http://127.0.0.1:3100/login");
  });

  it("lets a signed-out visitor through to the login page", async () => {
    const response = await visit("/login");

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
