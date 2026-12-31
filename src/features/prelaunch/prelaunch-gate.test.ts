import { describe, expect, it } from "vitest";

import { decidePrelaunchAccess, isPrelaunchLocked, readPrelaunchSettings } from "./prelaunch-gate";

const startsAt = new Date("2026-12-31T11:30:00.000Z");
const beforeStart = new Date("2026-12-30T04:00:00.000Z");
const validStart = "2026-12-31T18:30:00+07:00";

// Pairing checks: each guard row first proves the gate does lock in the
// neighbouring state, so a skeleton that never locks cannot pass the guard.
function expectLockedBeforeStart(): void {
  expect(isPrelaunchLocked(new Date(startsAt.getTime() - 1), startsAt, true)).toBe(true);
}

function expectGateOnWithValidStart(): void {
  expect(readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: "true", EVENT_START_AT: validStart })).toEqual({
    enabled: true,
    startsAt,
  });
}

function expectAwardsLockedToCountdown(): void {
  expect(decidePrelaunchAccess("/awards", true)).toEqual({ kind: "redirect", to: "/countdown" });
}

describe("isPrelaunchLocked (AC-S-09, CD-1, CD-4)", () => {
  it("locks one millisecond before the start", () => {
    expect(isPrelaunchLocked(new Date(startsAt.getTime() - 1), startsAt, true)).toBe(true);
  });

  it("lifts the lock at the exact start instant", () => {
    expectLockedBeforeStart();
    expect(isPrelaunchLocked(new Date(startsAt.getTime()), startsAt, true)).toBe(false);
  });

  it("keeps the lock lifted one millisecond after the start", () => {
    expectLockedBeforeStart();
    expect(isPrelaunchLocked(new Date(startsAt.getTime() + 1), startsAt, true)).toBe(false);
  });

  it.each<[string, Date, Date | null, boolean]>([
    ["the gate is off", beforeStart, startsAt, false],
    ["the start is null", beforeStart, null, true],
    ["the start is an invalid Date", beforeStart, new Date("not a date"), true],
    ["now is an invalid Date", new Date("not a date"), startsAt, true],
  ])("does not lock when %s", (_label, now, start, enabled) => {
    expectLockedBeforeStart();
    expect(isPrelaunchLocked(now, start, enabled)).toBe(false);
  });
});

describe("readPrelaunchSettings (A-24, HP-2, D-14)", () => {
  it("turns the gate on for the literal true with a valid start", () => {
    expect(readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: "true", EVENT_START_AT: validStart })).toEqual({
      enabled: true,
      startsAt,
    });
  });

  it.each<string | undefined>([undefined, "", "1", "yes", "on", "false", "garbage", "TRUE", " true", "true "])(
    "keeps the gate off for the flag %s (provisional: only the exact lowercase true turns it on)",
    (flag) => {
      expectGateOnWithValidStart();
      expect(readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: flag, EVENT_START_AT: validStart }).enabled).toBe(false);
    },
  );

  it("reads a UTC start as the same instant", () => {
    expect(
      readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: "true", EVENT_START_AT: "2026-12-31T11:30:00Z" }).startsAt,
    ).toEqual(startsAt);
  });

  it("reads the start whatever the flag says, so the homepage countdown can use it", () => {
    expect(readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: undefined, EVENT_START_AT: validStart })).toEqual({
      enabled: false,
      startsAt,
    });
  });

  it.each<string | undefined>([undefined, "", "   ", "soon", "2026-12-31T18:30:00", "2026-12-31", "2026-13-01T10:00:00Z"])(
    "gives a null start and the gate off for the start %s",
    (start) => {
      expectGateOnWithValidStart();
      expect(readPrelaunchSettings({ PRELAUNCH_GATE_ENABLED: "true", EVENT_START_AT: start })).toEqual({
        enabled: false,
        startsAt: null,
      });
    },
  );
});

describe("decidePrelaunchAccess (CD-1, CD-5, A-24)", () => {
  it.each([
    "/",
    "/awards",
    "/kudos",
    "/profile",
    "/login",
    "/auth/callback",
    "/auth/demo-provider",
    "/anything-else",
    "/api/other",
  ])("sends %s to the countdown while locked", (pathname) => {
    expect(decidePrelaunchAccess(pathname, true)).toEqual({ kind: "redirect", to: "/countdown" });
  });

  it.each(["/countdown", "/api/event-start", "/favicon.ico", "/placeholders/avatar-01.svg", "/_next/static/chunks/main.js"])(
    "lets %s through while locked",
    (pathname) => {
      expectAwardsLockedToCountdown();
      expect(decidePrelaunchAccess(pathname, true)).toEqual({ kind: "continue" });
    },
  );

  it.each([
    "/countdown/x",
    "/countdownx",
    "/countdown/",
    "/api/event-start/x",
    "/api/event-startx",
    "/api/event-start/",
    "/API/EVENT-START",
    "//countdown",
    "/%63ountdown",
    "/countdown%2F",
    "/placeholdersx/a.svg",
    "/_nextx/static/a.js",
    "/favicon.icox",
  ])("does not exempt the look-alike %s while locked", (pathname) => {
    expect(decidePrelaunchAccess(pathname, true)).toEqual({ kind: "redirect", to: "/countdown" });
  });

  it("sends /countdown to / when nothing is locked", () => {
    expect(decidePrelaunchAccess("/countdown", false)).toEqual({ kind: "redirect", to: "/" });
  });

  it.each(["/", "/awards", "/login", "/api/event-start"])(
    "leaves %s to the existing rules when nothing is locked",
    (pathname) => {
      expectAwardsLockedToCountdown();
      expect(decidePrelaunchAccess(pathname, false)).toEqual({ kind: "continue" });
    },
  );
});
