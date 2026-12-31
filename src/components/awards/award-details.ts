import type { AwardSlug } from "../../lib/awards/award-catalog";

export type AwardUnit = "individual" | "team" | "individual-or-team";

export type AwardPrize = {
  /** The amount as the design writes it, for example "7.000.000 VNĐ". */
  amount: string;
  /** Who the amount is for when an award has more than one. */
  audience: "each" | "individual" | "team";
};

export type AwardDetail = {
  slug: AwardSlug;
  name: string;
  /** The number of awards as the design writes it, for example "02". */
  quantity: string;
  unit: AwardUnit;
  prizes: readonly AwardPrize[];
};

export const awardDetails: readonly AwardDetail[] = [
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

const shortMenuLabels: Partial<Record<AwardSlug, string>> = {
  mvp: "MVP",
};

/** The award menu writes MVP without the words in brackets; every other entry uses the full name. */
export const awardMenuLabel = (award: AwardDetail): string => shortMenuLabels[award.slug] ?? award.name;

export const awardImageSrc = (slug: AwardSlug): string => `/placeholders/award-${slug}.svg`;
