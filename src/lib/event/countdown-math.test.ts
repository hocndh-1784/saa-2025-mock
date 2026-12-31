import { describe, expect, it } from "vitest";

import { computeCountdown } from "./countdown-math";

const startsAt = new Date("2025-12-26T18:30:00+07:00");
const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const before = (milliseconds: number) => new Date(startsAt.getTime() - milliseconds);
const over = { days: "00", hours: "00", minutes: "00", isOver: true };

describe("computeCountdown (AC-A-03)", () => {
  it.each([
    ["61 minutes", 61 * minute, { days: "00", hours: "01", minutes: "01" }],
    ["exactly 5 days", 5 * day, { days: "05", hours: "00", minutes: "00" }],
    ["23 hours 59 minutes", 23 * hour + 59 * minute, { days: "00", hours: "23", minutes: "59" }],
    ["12 days 7 hours 9 minutes", 12 * day + 7 * hour + 9 * minute, { days: "12", hours: "07", minutes: "09" }],
  ])("shows two-digit parts with %s left", (_label, remaining, parts) => {
    expect(computeCountdown(before(remaining), startsAt)).toEqual({ ...parts, isOver: false });
  });

  it("drops a started minute instead of rounding it up", () => {
    const remaining = 1 * day + 2 * hour + 3 * minute + 59 * second;

    expect(computeCountdown(before(remaining), startsAt)).toEqual({
      days: "01",
      hours: "02",
      minutes: "03",
      isOver: false,
    });
  });

  it("shows zeros and is over at the exact start", () => {
    expect(computeCountdown(startsAt, startsAt)).toEqual(over);
  });

  it.each([
    ["one millisecond", 1],
    ["three days", 3 * day],
  ])("shows zeros, never a negative part, %s after the start", (_label, elapsed) => {
    expect(computeCountdown(new Date(startsAt.getTime() + elapsed), startsAt)).toEqual(over);
  });

  it("treats a missing start as already over (HP-2)", () => {
    expect(computeCountdown(new Date("2025-12-01T00:00:00+07:00"), null)).toEqual(over);
  });
});
