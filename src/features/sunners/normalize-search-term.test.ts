import { describe, expect, it } from "vitest";

import { normalizeSearchTerm } from "./normalize-search-term";

describe("normalizeSearchTerm (KC-2)", () => {
  it("trims, collapses inner spaces and lower-cases", () => {
    expect(normalizeSearchTerm("  Nguyễn   Văn   A  ")).toBe("nguyen van a");
  });

  it("strips Vietnamese diacritics, including đ and Đ", () => {
    expect(normalizeSearchTerm("Đặng Thị Hồng")).toBe("dang thi hong");
    expect(normalizeSearchTerm("Đỗ Đức Đạt")).toBe("do duc dat");
    expect(normalizeSearchTerm("đường")).toBe("duong");
  });

  it("gives the same result for composed and decomposed text", () => {
    const composed = "Nguyễn";
    const decomposed = composed.normalize("NFD");

    expect(decomposed).not.toBe(composed);
    expect(normalizeSearchTerm(decomposed)).toBe(normalizeSearchTerm(composed));
    expect(normalizeSearchTerm(composed)).toBe("nguyen");
  });

  it("keeps at most 50 characters", () => {
    expect(normalizeSearchTerm("a".repeat(50))).toBe("a".repeat(50));
    expect(normalizeSearchTerm("a".repeat(51))).toBe("a".repeat(50));
  });

  it("caps after stripping, so 51 accented letters keep 50 plain letters", () => {
    expect(normalizeSearchTerm("ệ".repeat(50))).toBe("e".repeat(50));
    expect(normalizeSearchTerm("ệ".repeat(51))).toBe("e".repeat(50));
  });

  it("never ends a capped term with a space: the 50th character of 51 is a space, the result is 49 letters", () => {
    expect(normalizeSearchTerm("a".repeat(49) + " b")).toBe("a".repeat(49));
  });

  it("gives the empty no-search value for blank input and keeps a real term", () => {
    expect(normalizeSearchTerm("   ")).toBe("");
    expect(normalizeSearchTerm(" a ")).toBe("a");
  });
});
