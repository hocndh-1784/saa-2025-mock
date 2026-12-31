import { describe, expect, it } from "vitest";

import { parseEventStart } from "./event-start";

describe("parseEventStart (AC-A-03)", () => {
  it.each([
    ["an offset time", "2025-12-26T18:30:00+07:00", "2025-12-26T11:30:00.000Z"],
    ["a UTC time", "2025-12-26T11:30:00Z", "2025-12-26T11:30:00.000Z"],
  ])("reads %s as that instant", (_label, value, expectedInstant) => {
    expect(parseEventStart(value)?.toISOString()).toBe(expectedInstant);
  });

  it.each([
    ["a missing value", undefined],
    ["an empty value", ""],
    ["only spaces", "   "],
    ["text that is not a date", "soon"],
    ["an impossible date", "2025-13-45T99:99:00+07:00"],
  ])("returns null for %s", (_label, value) => {
    expect(parseEventStart(value)).toBeNull();
  });
});
