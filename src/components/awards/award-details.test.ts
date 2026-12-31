import { describe, expect, it } from "vitest";

import { awardCatalog, resolveAwardHash } from "../../lib/awards/award-catalog";
import { awardDetails, type AwardDetail } from "./award-details";

// AW-1 with the adopted list of Q10. The frame of screen zFYDgyj_pD repeats
// the Top Talent sample on four of the six blocks, so it is not the source.

const adoptedList: AwardDetail[] = [
  {
    slug: "top-talent",
    name: "Top Talent",
    quantity: "10",
    unit: "individual",
    prizes: [{ amount: "7.000.000 VNĐ", audience: "each" }],
  },
  {
    slug: "top-project",
    name: "Top Project",
    quantity: "02",
    unit: "team",
    prizes: [{ amount: "15.000.000 VNĐ", audience: "each" }],
  },
  {
    slug: "top-project-leader",
    name: "Top Project Leader",
    quantity: "03",
    unit: "individual",
    prizes: [{ amount: "7.000.000 VNĐ", audience: "each" }],
  },
  {
    slug: "best-manager",
    name: "Best Manager",
    quantity: "01",
    unit: "individual",
    prizes: [{ amount: "10.000.000 VNĐ", audience: "each" }],
  },
  {
    slug: "signature-2025-creator",
    name: "Signature 2025 - Creator",
    quantity: "01",
    unit: "individual-or-team",
    prizes: [
      { amount: "5.000.000 VNĐ", audience: "individual" },
      { amount: "8.000.000 VNĐ", audience: "team" },
    ],
  },
  {
    slug: "mvp",
    name: "MVP (Most Valuable Person)",
    quantity: "01",
    unit: "individual",
    prizes: [{ amount: "15.000.000 VNĐ", audience: "each" }],
  },
];

describe("awardDetails against the catalogue", () => {
  it("holds one entry per catalogue slug, in catalogue order, and nothing else", () => {
    expect(awardDetails.map((detail) => detail.slug)).toEqual(awardCatalog.map((award) => award.slug));
  });

  it("gives every entry a slug that the hash resolver maps to itself", () => {
    expect(awardDetails).toHaveLength(6);
    for (const detail of awardDetails) {
      expect(resolveAwardHash(`#${detail.slug}`)).toBe(detail.slug);
    }
  });
});

describe("awardDetails content (AW-1)", () => {
  for (const expected of adoptedList) {
    it(`${expected.name}: ${expected.quantity}, ${expected.unit}, ${expected.prizes.map((prize) => prize.amount).join(" and ")}`, () => {
      expect(awardDetails.find((detail) => detail.slug === expected.slug)).toEqual(expected);
    });
  }

  it("writes every quantity with two digits and every amount in the design's format", () => {
    expect(awardDetails).toHaveLength(6);
    for (const detail of awardDetails) {
      expect(detail.quantity).toMatch(/^\d{2}$/);
      for (const prize of detail.prizes) {
        expect(prize.amount).toMatch(/^\d{1,2}\.000\.000 VNĐ$/);
      }
    }
  });
});

describe("awardDetails prizes (AW-7)", () => {
  it("gives only Signature two prizes: the individual one first, then the team one", () => {
    const withTwoPrizes = awardDetails.filter((detail) => detail.prizes.length !== 1);

    expect(withTwoPrizes.map((detail) => detail.slug)).toEqual(["signature-2025-creator"]);
    expect(withTwoPrizes[0]?.prizes.map((prize) => prize.audience)).toEqual(["individual", "team"]);
  });

  it("marks a single prize as one per award", () => {
    const singlePrizes = awardDetails.filter((detail) => detail.prizes.length === 1);

    expect(singlePrizes).toHaveLength(5);
    expect(singlePrizes.every((detail) => detail.prizes[0]?.audience === "each")).toBe(true);
  });
});
