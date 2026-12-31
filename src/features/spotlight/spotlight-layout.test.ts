import { afterEach, describe, expect, it, vi } from "vitest";

import { spotlightLayout } from "./spotlight-layout";

const names = ["An", "Bình", "Chi"];
const manyNames = Array.from({ length: 160 }, (_, index) => `Sunner ${String(index + 1).padStart(3, "0")}`);

const inBounds = (value: number) => value >= 0 && value <= 1;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("spotlightLayout (KB-19, A-11)", () => {
  it("gives the same layout for the same names and seed", () => {
    const first = spotlightLayout(names, 7);

    expect(spotlightLayout(names, 7)).toEqual(first);
    expect(first).toHaveLength(3);
  });

  it("gives another layout for another seed", () => {
    expect(spotlightLayout(names, 8)).not.toEqual(spotlightLayout(names, 7));
    expect(spotlightLayout(names, 7)).toHaveLength(3);
  });

  it("places each name once, in input order, inside the bounds", () => {
    const nodes = spotlightLayout(names, 7);

    expect(nodes.map((node) => node.name)).toEqual(names);
    for (const node of nodes) {
      expect(inBounds(node.x)).toBe(true);
      expect(inBounds(node.y)).toBe(true);
    }
  });

  it("never calls Math.random", () => {
    const random = vi.spyOn(Math, "random");

    const nodes = spotlightLayout(names, 7);

    expect(random).not.toHaveBeenCalled();
    expect(nodes).toHaveLength(3);
  });

  it("gives no nodes for no names and one node for one name", () => {
    expect(spotlightLayout([], 7)).toEqual([]);
    expect(spotlightLayout(["An"], 7)).toHaveLength(1);
  });

  it("places a repeated name once", () => {
    expect(spotlightLayout(["An", "An", "Bình"], 7).map((node) => node.name)).toEqual(["An", "Bình"]);
  });

  it("lays out 160 names inside the bounds, over at least 100 positions", () => {
    const nodes = spotlightLayout(manyNames, 7);
    const positions = new Set(nodes.map((node) => `${node.x}:${node.y}`));

    expect(nodes).toHaveLength(160);
    expect(nodes.every((node) => inBounds(node.x) && inBounds(node.y))).toBe(true);
    expect(positions.size).toBeGreaterThanOrEqual(100);
  });
});
