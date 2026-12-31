import { describe, expect, it } from "vitest";

import { highlightPageLabel } from "./highlight-page-label";

describe("highlightPageLabel (AC-S-10, KB-3)", () => {
  it("reads index 1 of 5 as 2/5", () => {
    expect(highlightPageLabel(1, 5)).toBe("2/5");
  });

  it.each([
    [0, 5, "1/5"],
    [4, 5, "5/5"],
  ])("reads index %i of %i as %s", (index, total, label) => {
    expect(highlightPageLabel(index, total)).toBe(label);
  });

  it("labels a single card as 1/1", () => {
    expect(highlightPageLabel(0, 1)).toBe("1/1");
    expect(highlightPageLabel(1, 5)).toBe("2/5");
  });

  it("gives no label when there are no cards", () => {
    expect(highlightPageLabel(0, 0)).toBeNull();
    expect(highlightPageLabel(0, 1)).toBe("1/1");
  });

  it("gives no label for an index outside the range", () => {
    expect(highlightPageLabel(5, 5)).toBeNull();
    expect(highlightPageLabel(-1, 5)).toBeNull();
    expect(highlightPageLabel(4, 5)).toBe("5/5");
  });
});
