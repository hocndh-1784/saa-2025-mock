import { describe, expect, it } from "vitest";

import { starLevel } from "./star-level";

describe("starLevel (AC-S-02, KB-6)", () => {
  it.each([
    [10, 1],
    [19, 1],
    [20, 2],
    [49, 2],
    [50, 3],
    [1000000, 3],
  ])("%i kudos received gives level %i", (received, level) => {
    expect(starLevel(received)).toBe(level);
  });

  it("gives no star below 10, at 0 and at 9", () => {
    expect(starLevel(0)).toBe(0);
    expect(starLevel(9)).toBe(0);
    expect(starLevel(10)).toBe(1);
  });

  it("treats a negative count as no star", () => {
    expect(starLevel(-1)).toBe(0);
    expect(starLevel(10)).toBe(1);
  });

  it("treats NaN as no star", () => {
    expect(starLevel(Number.NaN)).toBe(0);
    expect(starLevel(10)).toBe(1);
  });

  it("counts a fraction only once it is a whole kudos", () => {
    expect(starLevel(9.99)).toBe(0);
    expect(starLevel(10.5)).toBe(1);
    expect(starLevel(49.9)).toBe(2);
  });
});
