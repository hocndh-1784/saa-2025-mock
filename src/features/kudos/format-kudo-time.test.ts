import { afterEach, describe, expect, it, vi } from "vitest";

import { formatKudoTime } from "./format-kudo-time";

const zones = ["America/Los_Angeles", "Pacific/Kiritimati", "UTC"];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("formatKudoTime (AC-S-03, KB-5)", () => {
  it.each(zones)("renders the spec example in Asia/Ho_Chi_Minh under TZ %s", (zone) => {
    vi.stubEnv("TZ", zone);

    expect(formatKudoTime(new Date("2025-10-30T03:00:00Z"))).toBe("10:00 - 10/30/2025");
  });

  it.each(zones)("moves to the next day at 17:00 UTC under TZ %s", (zone) => {
    vi.stubEnv("TZ", zone);

    expect(formatKudoTime(new Date("2025-10-30T16:59:59.999Z"))).toBe("23:59 - 10/30/2025");
    expect(formatKudoTime(new Date("2025-10-30T17:00:00Z"))).toBe("00:00 - 10/31/2025");
  });

  it("renders midnight as 00:00 on the local date of the zone", () => {
    expect(formatKudoTime(new Date("2026-01-01T17:00:00Z"))).toBe("00:00 - 01/02/2026");
  });

  it.each(zones)("does not follow the zone of the machine under TZ %s", (zone) => {
    vi.stubEnv("TZ", zone);

    expect(formatKudoTime(new Date("2026-01-05T20:30:00Z"))).toBe("03:30 - 01/06/2026");
    expect(formatKudoTime(new Date("2026-01-05T02:05:00Z"))).toBe("09:05 - 01/05/2026");
  });

  it("returns an empty string for an invalid date and still formats a valid one", () => {
    expect(formatKudoTime(new Date("not a date"))).toBe("");
    expect(formatKudoTime(new Date(Date.UTC(2026, 0, 5, 2, 5)))).toBe("09:05 - 01/05/2026");
  });
});
