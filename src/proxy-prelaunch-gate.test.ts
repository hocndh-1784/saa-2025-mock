import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { userA } from "../tests/fixtures/synthetic-accounts";
import { config, proxy } from "./proxy";

// Session cookies reach the auth endpoint through a mocked fetch that answers 401, so no test
// reaches the network. The start is 2026-12-31T11:30:00Z; the clock starts at 2026-12-30T04:00Z.

const appOrigin = "http://127.0.0.1:3100";
const eventStart = "2026-12-31T18:30:00+07:00";
const beforeStart = "2026-12-30T04:00:00.000Z";
const sessionValue = JSON.stringify({
  access_token: "synthetic-access-token",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.parse("2026-12-30T05:00:00Z") / 1000),
  refresh_token: "synthetic-refresh-token",
  user: { id: userA.id, aud: "authenticated", role: "authenticated", email: userA.email },
});
const signedInCookie = `sb-127-auth-token=${encodeURIComponent(sessionValue)}`;

let authFetch: MockInstance<typeof fetch>;

function visit(path: string, options: { host?: string; cookie?: string } = {}) {
  const headers: Record<string, string> = { host: options.host ?? "127.0.0.1:3100" };
  if (options.cookie) {
    headers.cookie = options.cookie;
  }
  return proxy(new NextRequest(`${appOrigin}${path}`, { headers }));
}

function setGate(enabled: string, startsAt: string) {
  vi.stubEnv("PRELAUNCH_GATE_ENABLED", enabled);
  vi.stubEnv("EVENT_START_AT", startsAt);
}

function authServerCalls(): string[] {
  return authFetch.mock.calls.map(([input]) => String(input)).filter((url) => url.includes("/auth/v1/"));
}

async function locationOf(path: string): Promise<string | null> {
  return (await visit(path)).headers.get("location");
}

// Pairing check: a guard row first sees the site locked one millisecond before the start.
async function expectLockedBeforeStart(): Promise<void> {
  vi.setSystemTime(new Date("2026-12-31T11:29:59.999Z"));
  expect(await locationOf("/awards")).toBe(`${appOrigin}/countdown`);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "not-a-real-key");
  setGate("", "");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(beforeStart));
  authFetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("{}", { status: 401 }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("proxy while the gate is locked (CD-1, A-24)", () => {
  beforeEach(() => setGate("true", eventStart));

  it.each(["/", "/awards", "/login", "/auth/demo-provider"])(
    "sends %s to the countdown on this origin with the cache rule of the other redirects",
    async (path) => {
      const response = await visit(path);

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(`${appOrigin}/countdown`);
      expect(response.headers.get("cache-control")).toBe("no-store");
    },
  );

  it("drops the query when it sends a visitor to the countdown", async () => {
    const response = await visit("/awards?next=https://evil.test/&redirect=//evil.test/");

    expect(response.headers.get("location")).toBe(`${appOrigin}/countdown`);
  });

  it.each(["/countdown", "/api/event-start"])("lets %s through without a redirect", async (path) => {
    const response = await visit(path);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("decides the lock before it reads the session: no auth server call while locked", async () => {
    await visit("/awards", { cookie: signedInCookie });

    expect(authServerCalls()).toEqual([]);
  });

  it("sends a visitor who holds a session to the countdown too", async () => {
    const response = await visit("/awards", { cookie: signedInCookie });

    expect(response.headers.get("location")).toBe(`${appOrigin}/countdown`);
  });

  it.each<[string, string]>([
    ["/awards", "saa.example.test"],
    ["/countdown", "192.168.1.10:3100"],
    ["/api/event-start", "localhost:99999"],
  ])("answers 400 with no redirect for %s on the host %s while locked", async (path, host) => {
    expect(await locationOf("/awards")).toBe(`${appOrigin}/countdown`);

    const response = await visit(path, { host });

    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
  });
});

describe("proxy at the start and with a missing or malformed start (CD-4, HP-2)", () => {
  it("behaves as with the gate off at the exact start instant", async () => {
    setGate("true", eventStart);
    await expectLockedBeforeStart();

    vi.setSystemTime(new Date("2026-12-31T11:30:00.000Z"));

    expect(await locationOf("/awards")).toBe(`${appOrigin}/login`);
  });

  it("behaves as with the gate off one millisecond after the start", async () => {
    setGate("true", eventStart);
    await expectLockedBeforeStart();

    vi.setSystemTime(new Date("2026-12-31T11:30:00.001Z"));

    expect(await locationOf("/")).toBe(`${appOrigin}/login`);
  });

  it.each(["", "soon", "2026-12-31T18:30:00"])(
    "applies the existing rules, not the countdown, for the start %s",
    async (start) => {
      setGate("true", eventStart);
      expect(await locationOf("/awards")).toBe(`${appOrigin}/countdown`);

      setGate("true", start);

      expect(await locationOf("/awards")).toBe(`${appOrigin}/login`);
    },
  );
});

describe("proxy with the gate off (CD-5, A-24)", () => {
  it("sends /countdown to / (intentional RED: today it goes to /login)", async () => {
    const response = await visit("/countdown");

    expect(response.headers.get("location")).toBe(`${appOrigin}/`);
  });

  it("sends a signed-out visitor of / on to /login, the second hop", async () => {
    const response = await visit("/");

    expect(response.headers.get("location")).toBe(`${appOrigin}/login`);
  });

  it("answers the event start to a signed-out visitor", async () => {
    const response = await visit("/api/event-start");

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("sends /countdown to / once the start has passed", async () => {
    setGate("true", eventStart);
    vi.setSystemTime(new Date("2027-01-01T00:00:00.000Z"));

    const response = await visit("/countdown");

    expect(response.headers.get("location")).toBe(`${appOrigin}/`);
  });
});

describe("proxy plumbing", () => {
  it("reads the session in the same request when the gate is off (control for the locked case)", async () => {
    await visit("/awards", { cookie: signedInCookie });

    expect(authServerCalls().some((url) => url.includes("/auth/v1/user"))).toBe(true);
  });

  it("keeps static assets out of the proxy and lets the countdown and event start through it", () => {
    const pattern = new RegExp(`^${config.matcher[0]}$`);

    for (const path of ["/_next/static/chunks/main.js", "/placeholders/avatar-01.svg", "/favicon.ico"]) {
      expect(pattern.test(path), path).toBe(false);
    }
    expect(pattern.test("/countdown")).toBe(true);
    expect(pattern.test("/api/event-start")).toBe(true);
  });
});
