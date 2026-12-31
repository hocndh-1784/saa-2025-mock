import { describe, expect, it } from "vitest";

import { awardCatalog, resolveAwardHash } from "./award-catalog";

const slugsInOrder = [
  "top-talent",
  "top-project",
  "top-project-leader",
  "best-manager",
  "signature-2025-creator",
  "mvp",
];

describe("awardCatalog", () => {
  it("lists the six awards in the order of the awards page", () => {
    expect(awardCatalog.map((award) => award.slug)).toEqual(slugsInOrder);
  });
});

describe("resolveAwardHash (AC-A-04)", () => {
  it.each(slugsInOrder)("returns %s for its own hash", (slug) => {
    expect(resolveAwardHash(`#${slug}`)).toBe(slug);
  });

  it.each([
    ["no hash", ""],
    ["a bare hash sign", "#"],
    ["an unknown award", "#best-team"],
    ["a slug with a suffix", "#mvp-2024"],
    ["a script-like value", "#<script>alert(1)</script>"],
  ])("falls back to top-talent for %s", (_label, hash) => {
    expect(resolveAwardHash(hash)).toBe("top-talent");
  });
});
