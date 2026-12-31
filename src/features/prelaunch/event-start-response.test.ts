import { afterEach, describe, expect, it, vi } from "vitest";

import { buildEventStartBody } from "./event-start-response";

const now = new Date("2026-12-30T04:00:00.000Z");
const configured = "2026-12-31T18:30:00+07:00";
const nowIso = "2026-12-30T04:00:00.000Z";
const startIso = "2026-12-31T11:30:00.000Z";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("buildEventStartBody (CD-3, HP-2)", () => {
  it("answers the configured instant in UTC and the injected clock", () => {
    expect(buildEventStartBody({ EVENT_START_AT: configured }, now)).toEqual({ startsAt: startIso, serverNow: nowIso });
  });

  it("reads a UTC start as the same instant", () => {
    expect(buildEventStartBody({ EVENT_START_AT: "2026-12-31T11:30:00Z" }, now)).toEqual({
      startsAt: startIso,
      serverNow: nowIso,
    });
  });

  it.each<string | undefined>([undefined, "", "soon", "2026-12-31T18:30:00", "2026-12-31", "2026-13-01T10:00:00Z"])(
    "answers a null startsAt for the start %s and still answers the clock",
    (start) => {
      expect(buildEventStartBody({ EVENT_START_AT: start }, now)).toEqual({ startsAt: null, serverNow: nowIso });
    },
  );

  it("gives the same answer in another time zone", () => {
    vi.stubEnv("TZ", "Pacific/Kiritimati");

    expect(buildEventStartBody({ EVENT_START_AT: configured }, now)).toEqual({ startsAt: startIso, serverNow: nowIso });
  });

  it("answers exactly two keys and nothing about the gate, the user or the environment", () => {
    const body = buildEventStartBody(
      {
        EVENT_START_AT: configured,
        PRELAUNCH_GATE_ENABLED: "true",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      },
      now,
    );

    expect(Object.keys(body).sort()).toEqual(["serverNow", "startsAt"]);
    expect(body).toEqual({ startsAt: startIso, serverNow: nowIso });
  });
});
