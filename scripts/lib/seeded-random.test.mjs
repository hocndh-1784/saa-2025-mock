import { describe, expect, it } from "vitest";

import { createSeededRandom, pickFrom } from "./seeded-random.mjs";

const take = (nextRandom, count) => Array.from({ length: count }, () => nextRandom());

describe("createSeededRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    expect(take(createSeededRandom(2025), 20)).toEqual(take(createSeededRandom(2025), 20));
  });

  it("gives a different sequence for a different seed", () => {
    expect(take(createSeededRandom(2025), 20)).not.toEqual(take(createSeededRandom(2026), 20));
  });

  it("stays inside [0, 1) and does not repeat one value", () => {
    const values = take(createSeededRandom(1), 500);

    expect(values.filter((value) => value < 0 || value >= 1)).toEqual([]);
    expect(new Set(values).size).toBeGreaterThan(490);
  });
});

describe("pickFrom", () => {
  it("returns the first item at 0 and the last item just below 1", () => {
    const items = ["first", "middle", "last"];

    expect(pickFrom(() => 0, items)).toBe("first");
    expect(pickFrom(() => 0.999999, items)).toBe("last");
  });
});
